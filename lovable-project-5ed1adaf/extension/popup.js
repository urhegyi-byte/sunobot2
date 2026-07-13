(function() {
    'use strict';

    document.addEventListener('DOMContentLoaded', function() {
        var loadBtn = document.getElementById('loadBtn');
        var genBtn = document.getElementById('genBtn');
        var bufferBtn = document.getElementById('bufferBtn');
        var previewContainer = document.getElementById('previewContainer');
        var bufferStatus = document.getElementById('bufferStatus');

        var keyFields = [
            'hfApiKey', 'prodiaApiKey', 'cfAccountId', 'cfApiToken',
            'segmindApiKey', 'falApiKey', 'bufferAccessToken', 'bufferProfileIds'
        ];

        var selectedImage = null; // { url, dataUrl?, name }

        // ----- Betöltés a chrome.storage-ból -----
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            var loadKeys = keyFields.concat(['quarkData']);
            chrome.storage.local.get(loadKeys, function(result) {
                if (!result) return;
                keyFields.forEach(function(k) {
                    var el = document.getElementById(k);
                    if (el && result[k]) el.value = result[k];
                });
                if (result.quarkData) {
                    document.getElementById('trackTitle').value = result.quarkData.title || "";
                    document.getElementById('lyrics').value = result.quarkData.lyrics || "";
                    document.getElementById('musicPrompt').value = result.quarkData.style || "";
                }
            });
        }

        // Automata mentés minden kulcs mezőnél
        keyFields.forEach(function(k) {
            var el = document.getElementById(k);
            if (!el) return;
            el.addEventListener('input', function() {
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    var obj = {};
                    obj[k] = el.value.trim();
                    chrome.storage.local.set(obj);
                }
            });
        });

        // ----- Suno adatok betöltése gomb -----
        if (loadBtn) {
            loadBtn.addEventListener('click', function() {
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    chrome.storage.local.get(['quarkData'], function(result) {
                        if (result && result.quarkData) {
                            document.getElementById('trackTitle').value = result.quarkData.title || "";
                            document.getElementById('lyrics').value = result.quarkData.lyrics || "";
                            document.getElementById('musicPrompt').value = result.quarkData.style || "";
                            document.getElementById('socialOutput').innerText = "Adatok sikeresen beolvasva!";
                        }
                    });
                }
            });
        }

        // ----- Másolás gombok -----
        var copySocialBtn = document.getElementById('copySocialBtn');
        var copyVisualBtn = document.getElementById('copyVisualBtn');
        if (copySocialBtn) copySocialBtn.addEventListener('click', function() { navigator.clipboard.writeText(document.getElementById('socialOutput').innerText); });
        if (copyVisualBtn) copyVisualBtn.addEventListener('click', function() { navigator.clipboard.writeText(document.getElementById('visualOutput').innerText); });

        // ----- Kép kiválasztó -----
        function selectImage(card, imgEl, sourceName) {
            // Kiürítünk minden előző kiválasztást
            var allImgs = previewContainer.querySelectorAll('img');
            allImgs.forEach(function(i) { i.classList.remove('selected'); });
            var allCards = previewContainer.querySelectorAll('.image-card');
            allCards.forEach(function(c) { c.classList.remove('selected-card'); });
            imgEl.classList.add('selected');
            card.classList.add('selected-card');
            selectedImage = { url: imgEl.dataset.url || imgEl.src, name: sourceName };
        }

        // ----- Limit-hiba detektálás -----
        function isLimitStatus(status) {
            return status === 402 || status === 429 || status === 503;
        }
        function statusToLabel(status) {
            if (isLimitStatus(status)) return '⚠️ Napi limit elérve';
            if (status === 401 || status === 403) return '⚠️ Rossz vagy hiányzó kulcs';
            return '❌ Hiba (' + status + ')';
        }

        // ----- Generálás gomb -----
        if (genBtn) {
            genBtn.addEventListener('click', function() {
                var title = document.getElementById('trackTitle').value.trim();
                var lyrics = document.getElementById('lyrics').value.trim();
                var style = document.getElementById('musicPrompt').value.trim();
                var inst = document.getElementById('instructions').value.trim();

                var hfKey = document.getElementById('hfApiKey').value.trim();
                var prodiaKey = document.getElementById('prodiaApiKey').value.trim();
                var cfAccount = document.getElementById('cfAccountId').value.trim();
                var cfToken = document.getElementById('cfApiToken').value.trim();
                var segmindKey = document.getElementById('segmindApiKey').value.trim();
                var falKey = document.getElementById('falApiKey').value.trim();

                if (!title || !lyrics) {
                    alert("Kérlek, tölts be adatokat a Suno oldalról!");
                    return;
                }

                selectedImage = null;
                bufferStatus.innerText = '';

                var cleanLyricsSnippet = lyrics.split('\n').slice(0, 3).join(' ').replace(/["'\\]/g, '').substring(0, 150);
                var extraInstructions = inst ? ", " + inst : "";

                var cleanStyle = style.toLowerCase().replace(/[^a-z0-9]/g, '');
                var hashtag1 = cleanStyle ? "#" + cleanStyle : "#music";
                var localSocialPost = "🔥 MEGÉRKEZETT! 🔥\n\nHallgasd meg a legújabb tracket: '" + title + "'!\n🎵 Stílus: " + style + "\n\n🎧 Link a bioban, nyomd rá a hangerőt! " + hashtag1 + " #sunoai #newmusic";
                document.getElementById('socialOutput').innerText = localSocialPost;

                var basePrompt = "Simple album cover art for a track titled '" + title + "', style of " + style + ". Graphic design, inspired by: " + cleanLyricsSnippet + extraInstructions;
                document.getElementById('visualOutput').innerText = basePrompt;

                previewContainer.innerHTML = '';

                var sources = [
                    { name: '🌐 Pollinations (flux)', type: 'pollinations' },
                    { name: '🤗 Hugging Face (SDXL)', type: 'hf', key: hfKey, endpoint: 'stabilityai/stable-diffusion-xl-base-1.0' },
                    { name: '🎨 Prodia (SDXL)', type: 'prodia', key: prodiaKey },
                    { name: '☁️ Cloudflare (SDXL)', type: 'cloudflare', account: cfAccount, token: cfToken },
                    { name: '⚡ Segmind (SDXL)', type: 'segmind', key: segmindKey },
                    { name: '🚀 Fal.ai (flux-schnell)', type: 'fal', key: falKey }
                ];

                sources.forEach(function(src, idx) {
                    var card = document.createElement('div');
                    card.className = 'image-card';

                    var titleSpan = document.createElement('span');
                    titleSpan.className = 'card-title';
                    titleSpan.innerText = src.name;
                    card.appendChild(titleSpan);

                    var statusEl = document.createElement('div');
                    statusEl.className = 'status';
                    statusEl.innerText = 'Sorban állás... ⏳';
                    card.appendChild(statusEl);

                    previewContainer.appendChild(card);

                    setTimeout(function() {
                        var randomSeed = Math.floor(Math.random() * 999999);
                        runSource(src, basePrompt, randomSeed, card, statusEl);
                    }, idx * 300);
                });
            });
        }

        function attachImage(card, statusEl, sourceName, urlOrDataUrl) {
            var img = document.createElement('img');
            img.src = urlOrDataUrl;
            img.dataset.url = urlOrDataUrl;
            img.title = 'Kattints a kiválasztáshoz';
            img.addEventListener('click', function() { selectImage(card, img, sourceName); });
            if (card.contains(statusEl)) card.removeChild(statusEl);
            card.appendChild(img);
            var pick = document.createElement('div');
            pick.className = 'pick-label';
            pick.innerText = 'Kattints a kép kiválasztásához';
            card.appendChild(pick);
        }

        function showError(statusEl, msg, kind) {
            statusEl.innerText = msg;
            statusEl.className = 'status ' + (kind || 'err');
        }

        function blobToImage(blob, card, statusEl, sourceName) {
            var url = URL.createObjectURL(blob);
            attachImage(card, statusEl, sourceName, url);
        }

        function runSource(src, basePrompt, seed, card, statusEl) {
            statusEl.innerText = 'Generálás... 🎨';

            if (src.type === 'pollinations') {
                var url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(basePrompt) +
                          '?width=512&height=512&nologo=true&seed=' + seed + '&model=flux';
                var img = new Image();
                img.onload = function() { attachImage(card, statusEl, src.name, url); };
                img.onerror = function() { showError(statusEl, '⚠️ Napi limit vagy szerverhiba', 'warn'); };
                img.src = url;
                return;
            }

            if (src.type === 'hf') {
                if (!src.key) { showError(statusEl, '⚠️ Add meg a HF kulcsot', 'warn'); return; }
                fetch('https://api-inference.huggingface.co/models/' + src.endpoint, {
                    method: 'POST',
                    headers: {
                        'Authorization': 'Bearer ' + src.key,
                        'Content-Type': 'application/json',
                        'X-Wait-For-Model': 'true'
                    },
                    body: JSON.stringify({ inputs: basePrompt + ' seed:' + seed })
                }).then(function(res) {
                    if (!res.ok) { showError(statusEl, statusToLabel(res.status), isLimitStatus(res.status) ? 'warn' : 'err'); return null; }
                    return res.blob();
                }).then(function(blob) { if (blob) blobToImage(blob, card, statusEl, src.name); })
                  .catch(function() { showError(statusEl, '❌ HF hiba / időtúllépés'); });
                return;
            }

            if (src.type === 'prodia') {
                if (!src.key) { showError(statusEl, '⚠️ Add meg a Prodia kulcsot', 'warn'); return; }
                // Prodia v2: POST /v2/job, majd polling.
                fetch('https://api.prodia.com/v2/job', {
                    method: 'POST',
                    headers: {
                        'X-Prodia-Key': src.key,
                        'Content-Type': 'application/json',
                        'Accept': 'image/jpeg'
                    },
                    body: JSON.stringify({
                        type: 'inference.sdxl.txt2img.v1',
                        config: { prompt: basePrompt, seed: seed, steps: 25 }
                    })
                }).then(function(res) {
                    if (!res.ok) { showError(statusEl, statusToLabel(res.status), isLimitStatus(res.status) ? 'warn' : 'err'); return null; }
                    var ct = res.headers.get('content-type') || '';
                    if (ct.indexOf('image') !== -1) return res.blob();
                    return res.json().then(function(j) {
                        // Ha job ID-t kapunk vissza (régi flow) — polling
                        if (j && j.job) return pollProdia(j.job, src.key, statusEl);
                        if (j && j.imageUrl) return fetch(j.imageUrl).then(function(r) { return r.blob(); });
                        showError(statusEl, '❌ Prodia ismeretlen válasz'); return null;
                    });
                }).then(function(blob) { if (blob) blobToImage(blob, card, statusEl, src.name); })
                  .catch(function() { showError(statusEl, '❌ Prodia hiba'); });
                return;
            }

            if (src.type === 'cloudflare') {
                if (!src.account || !src.token) { showError(statusEl, '⚠️ Add meg a Cloudflare Account ID-t + tokent', 'warn'); return; }
                var cfUrl = 'https://api.cloudflare.com/client/v4/accounts/' + src.account +
                            '/ai/run/@cf/stabilityai/stable-diffusion-xl-base-1.0';
                fetch(cfUrl, {
                    method: 'POST',
                    headers: {
                        'Authorization': 'Bearer ' + src.token,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ prompt: basePrompt, num_steps: 20, seed: seed })
                }).then(function(res) {
                    if (!res.ok) { showError(statusEl, statusToLabel(res.status), isLimitStatus(res.status) ? 'warn' : 'err'); return null; }
                    return res.blob();
                }).then(function(blob) { if (blob) blobToImage(blob, card, statusEl, src.name); })
                  .catch(function() { showError(statusEl, '❌ Cloudflare hiba'); });
                return;
            }

            if (src.type === 'segmind') {
                if (!src.key) { showError(statusEl, '⚠️ Add meg a Segmind kulcsot', 'warn'); return; }
                fetch('https://api.segmind.com/v1/sdxl1.0-txt2img', {
                    method: 'POST',
                    headers: {
                        'x-api-key': src.key,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        prompt: basePrompt,
                        negative_prompt: 'blurry, low quality',
                        samples: 1, seed: seed, num_inference_steps: 25, guidance_scale: 7.5,
                        img_width: 1024, img_height: 1024
                    })
                }).then(function(res) {
                    if (!res.ok) { showError(statusEl, statusToLabel(res.status), isLimitStatus(res.status) ? 'warn' : 'err'); return null; }
                    return res.blob();
                }).then(function(blob) { if (blob) blobToImage(blob, card, statusEl, src.name); })
                  .catch(function() { showError(statusEl, '❌ Segmind hiba'); });
                return;
            }

            if (src.type === 'fal') {
                if (!src.key) { showError(statusEl, '⚠️ Add meg a Fal.ai kulcsot', 'warn'); return; }
                fetch('https://fal.run/fal-ai/flux/schnell', {
                    method: 'POST',
                    headers: {
                        'Authorization': 'Key ' + src.key,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        prompt: basePrompt,
                        image_size: 'square_hd',
                        num_inference_steps: 4,
                        seed: seed
                    })
                }).then(function(res) {
                    if (!res.ok) { showError(statusEl, statusToLabel(res.status), isLimitStatus(res.status) ? 'warn' : 'err'); return null; }
                    return res.json();
                }).then(function(j) {
                    if (!j) return;
                    var imgUrl = j && j.images && j.images[0] && j.images[0].url;
                    if (!imgUrl) { showError(statusEl, '❌ Fal: nincs kép az válaszban'); return; }
                    attachImage(card, statusEl, src.name, imgUrl);
                }).catch(function() { showError(statusEl, '❌ Fal.ai hiba'); });
                return;
            }
        }

        function pollProdia(jobId, key, statusEl) {
            var tries = 0;
            return new Promise(function(resolve) {
                function tick() {
                    tries++;
                    if (tries > 30) { showError(statusEl, '❌ Prodia timeout'); resolve(null); return; }
                    fetch('https://api.prodia.com/v2/job/' + jobId + '/result', {
                        headers: { 'X-Prodia-Key': key, 'Accept': 'image/jpeg' }
                    }).then(function(r) {
                        if (r.status === 202) { setTimeout(tick, 1500); return null; }
                        if (!r.ok) { showError(statusEl, statusToLabel(r.status), isLimitStatus(r.status) ? 'warn' : 'err'); resolve(null); return null; }
                        return r.blob();
                    }).then(function(b) { if (b) resolve(b); }).catch(function() { showError(statusEl, '❌ Prodia polling hiba'); resolve(null); });
                }
                tick();
            });
        }

        // ----- Buffer küldés -----
        if (bufferBtn) {
            bufferBtn.addEventListener('click', function() {
                var token = document.getElementById('bufferAccessToken').value.trim();
                var profileIds = document.getElementById('bufferProfileIds').value.trim();
                var text = document.getElementById('socialOutput').innerText;

                if (!token) { bufferStatus.innerText = '⚠️ Nincs Buffer access token megadva.'; return; }
                if (!profileIds) { bufferStatus.innerText = '⚠️ Nincs Buffer profil ID megadva.'; return; }
                if (!text || text.indexOf('itt jelenik meg') !== -1) { bufferStatus.innerText = '⚠️ Először generálj posztot.'; return; }
                if (!selectedImage || !selectedImage.url) { bufferStatus.innerText = '⚠️ Kattints egy képre a kiválasztáshoz.'; return; }
                if (selectedImage.url.indexOf('blob:') === 0) {
                    bufferStatus.innerText = '⚠️ A kiválasztott kép csak lokálisan érhető el (blob). Válassz Pollinations vagy Fal képet, aminek publikus URL-je van.';
                    return;
                }

                bufferStatus.innerText = '⏳ Küldés Bufferre...';

                var params = new URLSearchParams();
                params.append('access_token', token);
                profileIds.split(',').map(function(p) { return p.trim(); }).filter(Boolean).forEach(function(pid) {
                    params.append('profile_ids[]', pid);
                });
                params.append('text', text);
                params.append('media[photo]', selectedImage.url);
                params.append('media[thumbnail]', selectedImage.url);
                params.append('now', 'true');

                fetch('https://api.bufferapp.com/1/updates/create.json', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: params.toString()
                }).then(function(res) {
                    return res.json().then(function(j) { return { ok: res.ok, status: res.status, body: j }; });
                }).then(function(r) {
                    if (r.ok && r.body && r.body.success) {
                        var n = (r.body.updates || []).length;
                        bufferStatus.innerText = '✅ Elküldve Bufferre (' + n + ' profil)';
                    } else {
                        var msg = (r.body && (r.body.message || r.body.error)) || ('HTTP ' + r.status);
                        bufferStatus.innerText = '❌ Buffer hiba: ' + msg;
                    }
                }).catch(function(e) {
                    bufferStatus.innerText = '❌ Buffer hálózati hiba: ' + (e && e.message ? e.message : 'ismeretlen');
                });
            });
        }
    });
})();