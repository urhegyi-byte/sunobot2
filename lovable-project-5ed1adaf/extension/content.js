(function() {
    'use strict';

    function addQuarkButton() {
        if (!window.location.href.includes('suno.com')) return;
        if (document.getElementById('quark-btn')) return;

        var btn = document.createElement('button');
        btn.id = 'quark-btn';
        btn.innerText = 'Mentés';
        btn.style.position = 'fixed';
        btn.style.top = '20px';
        btn.style.right = '20px';
        btn.style.zIndex = '999999';
        btn.style.background = '#ff4500';
        btn.style.color = '#fff';
        btn.style.padding = '10px 15px';
        btn.style.border = 'none';
        btn.style.borderRadius = '5px';
        btn.style.cursor = 'pointer';
        btn.style.transition = 'background 0.3s ease';

        btn.onclick = function() {
            var songTitle = document.title || 'Ismeretlen dal';
            songTitle = songTitle.replace(' | Suno', '').replace('Suno - ', '');
            songTitle = songTitle.replace(/\s*by\s+The\s+Quark/i, '').trim();

            var fullText = '';
            if (document.body && document.body.innerText) {
                fullText = document.body.innerText;
            }

            var songStyle = 'Nincs stílus';
            var songLyrics = 'A dalszöveg nem található.';

            var styleStartMarker = "More\nEdit\nThe Quark";
            var styleStartIndex = fullText.indexOf(styleStartMarker);

            if (styleStartIndex !== -1) {
                var styleSearchArea = fullText.substring(styleStartIndex + styleStartMarker.length);
                
                var dateVersionRegex = /\d{4}\.[^\n]*\nv\d+\.\d+/i;
                var match = dateVersionRegex.exec(styleSearchArea);

                if (match) {
                    var rawStyle = styleSearchArea.substring(0, match.index).trim();
                    
                    // Intelligens szűrés a remix, mashup és számláló sorokra
                    var styleLines = rawStyle.split('\n');
                    var cleanedStyleLines = [];
                    var foundPrompt = false;
                    
                    for (var i = 0; i < styleLines.length; i++) {
                        var line = styleLines[i].trim();
                        if (!line) continue;
                        
                        if (!foundPrompt) {
                            var lowerLine = line.toLowerCase();
                            // Ha UI szemetet találunk (remix, mashup vagy csak tiszta számok/statisztika), átugorjuk
                            if (lowerLine === 'remix' || 
                                lowerLine === 'mashup' || 
                                lowerLine.includes('remix of') || 
                                /^\d+[\d\s\.,]*[km]?$/i.test(line)) {
                                continue;
                            } else {
                                foundPrompt = true; // Megvan az első valódi prompt sor
                            }
                        }
                        
                        if (foundPrompt) {
                            cleanedStyleLines.push(styleLines[i]);
                        }
                    }
                    
                    songStyle = cleanedStyleLines.join('\n').trim();
                    if (!songStyle) songStyle = "Nincs stílus";
                    
                    var lyricsStartIndex = styleStartIndex + styleStartMarker.length + match.index + match[0].length;
                    var lyricsSearchArea = fullText.substring(lyricsStartIndex);
                    
                    var lyricsEndMarker = "Edit Displayed Lyrics";
                    var lyricsEndIndex = lyricsSearchArea.indexOf(lyricsEndMarker);

                    if (lyricsEndIndex !== -1) {
                        songLyrics = lyricsSearchArea.substring(0, lyricsEndIndex).trim();
                    } else {
                        songLyrics = lyricsSearchArea.trim();
                    }

                    songLyrics = songLyrics.replace(/^[\s\d\.,\:kKmM\/\-\|]+/, '').trim();
                }
            }

            var data = {
                title: songTitle,
                lyrics: songLyrics,
                style: songStyle
            };
            
            chrome.storage.local.set({quarkData: data}, function() {
                var originalText = btn.innerText;
                var originalBg = btn.style.background;
                
                btn.innerText = 'Mentve!';
                btn.style.background = '#28a745';
                
                setTimeout(function() {
                    btn.innerText = originalText;
                    btn.style.background = originalBg;
                }, 1500);
            });
        };

        if (document.body) {
            document.body.appendChild(btn);
        }
    }

    setInterval(addQuarkButton, 1000);
})();