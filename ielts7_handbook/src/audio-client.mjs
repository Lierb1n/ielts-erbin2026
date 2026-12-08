/**
 * Shared Studio Neural MP3 + HTTP Range + 30-LRU + Youdao Short-Word + System Voice Audio Client.
 * Used across web pages (checkin.html, and any future pages) so English audio never falls back
 * to robotic default speechSynthesis when Studio Neural MP3s or Youdao audio are available.
 */
export function createSharedAudioClientScript({
  manifestUrls = ['./audio/checkin-audio-manifest.json', './audio/audio-manifest.json'],
  defaultAccent = 'en-GB'
} = {}) {
  const urlsJson = JSON.stringify(manifestUrls);
  const defAccJson = JSON.stringify(defaultAccent);

  return `
    (function () {
      const MANIFEST_URLS = ${urlsJson};
      const DEFAULT_ACCENT = ${defAccJson};
      const audioPlayer = typeof Audio !== 'undefined' ? new Audio() : null;
      if (audioPlayer) {
        audioPlayer.preload = 'auto';
        try {
          audioPlayer.playsInline = true;
          audioPlayer.setAttribute('playsinline', '');
        } catch (e) {}
      }

      let speakSeq = 0;
      let speechTimer = null;
      let audioLoadTimer = null;
      let activeSpeakingBtn = null;
      let activeSpeakingState = 'idle';
      let cachedVoices = [];
      let autoPlayBlockedNotified = false;

      const MAX_AUDIO_CACHE = 30;
      const audioBlobCache = new Map();
      const audioInFlight = new Map();
      const loadedManifests = new Array(MANIFEST_URLS.length).fill(null);
      let manifestsPromise = null;

      function isHttpOrigin() {
        return location.protocol === 'http:' || location.protocol === 'https:';
      }

      function ensureManifests() {
        if (manifestsPromise) return manifestsPromise;
        if (!isHttpOrigin() || typeof fetch !== 'function') {
          return Promise.resolve(loadedManifests);
        }
        manifestsPromise = Promise.all(
          MANIFEST_URLS.map((url, idx) =>
            fetch(url, { cache: 'no-cache' })
              .then(res => (res && res.ok ? res.json() : null))
              .then(json => {
                if (json && json.packs && json.uk) {
                  loadedManifests[idx] = json;
                  return json;
                }
                return null;
              })
              .catch(() => null)
          )
        );
        return manifestsPromise;
      }

      if (isHttpOrigin()) {
        ensureManifests();
      }

      function refreshVoices() {
        if (!('speechSynthesis' in window)) return [];
        try {
          const list = window.speechSynthesis.getVoices();
          if (Array.isArray(list) && list.length) cachedVoices = list;
        } catch (e) {}
        return cachedVoices;
      }

      function getCachedVoices() {
        return cachedVoices.length ? cachedVoices : refreshVoices();
      }

      if ('speechSynthesis' in window) {
        refreshVoices();
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
          window.speechSynthesis.onvoiceschanged = refreshVoices;
        }
        if (typeof window.speechSynthesis.addEventListener === 'function') {
          window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
        }
      }

      function cleanSpeechText(raw) {
        return String(raw || '')
          .replace(/\\*\\*/g, '')
          .replace(/^\\s*Q\\d+\\s*[:：.)\\-]?\\s*/i, '')
          .replace(/[\\r\\n]+/g, ' ')
          .replace(/\\s+/g, ' ')
          .trim();
      }

      function splitLongSpeechChunks(text, maxLen) {
        const limit = maxLen || 150;
        if (text.length <= limit) return [text];
        const sentences = text.match(/[^.!?;]+[.!?;]+(?:\\s+|$)|[^.!?;]+$/g) || [text];
        const chunks = [];
        let buf = '';
        for (const rawSeg of sentences) {
          const seg = rawSeg.trim();
          if (!seg) continue;
          if (!buf) buf = seg;
          else if (buf.length + 1 + seg.length <= limit) buf += ' ' + seg;
          else {
            chunks.push(buf);
            buf = seg;
          }
        }
        if (buf) chunks.push(buf);
        return chunks.length ? chunks : [text];
      }

      function getCachedBlobUrl(cacheKey) {
        if (!audioBlobCache.has(cacheKey)) return null;
        const url = audioBlobCache.get(cacheKey);
        audioBlobCache.delete(cacheKey);
        audioBlobCache.set(cacheKey, url);
        return url;
      }

      function putCachedBlobUrl(cacheKey, blobUrl) {
        if (!blobUrl) return;
        if (audioBlobCache.has(cacheKey)) {
          const prev = audioBlobCache.get(cacheKey);
          audioBlobCache.delete(cacheKey);
          if (prev && prev !== blobUrl) {
            try { URL.revokeObjectURL(prev); } catch (e) {}
          }
        }
        audioBlobCache.set(cacheKey, blobUrl);
        while (audioBlobCache.size > MAX_AUDIO_CACHE) {
          const oldestKey = audioBlobCache.keys().next().value;
          const oldestUrl = audioBlobCache.get(oldestKey);
          audioBlobCache.delete(oldestKey);
          if (oldestUrl) {
            try { URL.revokeObjectURL(oldestUrl); } catch (e) {}
          }
        }
      }

      function resolveManifestEntry(normKey, preferredAccent) {
        if (!normKey) return null;
        const order = preferredAccent === 'us' ? ['us', 'uk'] : ['uk', 'us'];
        for (let mIdx = 0; mIdx < loadedManifests.length; mIdx++) {
          const man = loadedManifests[mIdx];
          if (!man) continue;
          for (const acc of order) {
            const ref = man[acc] && man[acc][normKey];
            if (Array.isArray(ref) && ref.length >= 3 && man.packs[ref[0]]) {
              return {
                manifestIdx: mIdx,
                accent: acc,
                packName: man.packs[ref[0]],
                offset: ref[1],
                length: ref[2]
              };
            }
          }
        }
        return null;
      }

      async function fetchPackedAudioBlobUrl(normKey, preferredAccent) {
        if (!normKey || typeof fetch !== 'function') return null;
        await ensureManifests();
        const entry = resolveManifestEntry(normKey, preferredAccent);
        if (!entry) return null;

        const cacheKey = entry.manifestIdx + '|' + entry.accent + '|' + normKey;
        const cached = getCachedBlobUrl(cacheKey);
        if (cached) return cached;
        if (audioInFlight.has(cacheKey)) return audioInFlight.get(cacheKey);

        const task = (async () => {
          try {
            const endByte = entry.offset + entry.length - 1;
            const res = await fetch('./audio/' + entry.packName, {
              headers: { Range: 'bytes=' + entry.offset + '-' + endByte }
            });
            if (!res || (!res.ok && res.status !== 206)) return null;
            const rawBuf = await res.arrayBuffer();
            const slice = res.status === 206
              ? rawBuf.slice(0, entry.length)
              : rawBuf.slice(entry.offset, entry.offset + entry.length);
            if (!slice || slice.byteLength < 128) return null;
            const blobUrl = URL.createObjectURL(new Blob([slice], { type: 'audio/mpeg' }));
            putCachedBlobUrl(cacheKey, blobUrl);
            return blobUrl;
          } catch (e) {
            return null;
          } finally {
            audioInFlight.delete(cacheKey);
          }
        })();

        audioInFlight.set(cacheKey, task);
        return task;
      }

      function setAudioBtnState(btn, state, skipLabelSwap) {
        if (!btn) return;
        if (state === 'idle') {
          btn.classList.remove('loading', 'speaking');
          if (!skipLabelSwap && btn.dataset.origHtml !== undefined) {
            btn.innerHTML = btn.dataset.origHtml;
            delete btn.dataset.origHtml;
          }
          return;
        }
        btn.classList.remove('loading', 'speaking');
        if (skipLabelSwap) {
          if (state === 'loading') btn.classList.add('loading');
          else if (state === 'playing') btn.classList.add('speaking');
          return;
        }
        if (btn.dataset.origHtml === undefined) {
          btn.dataset.origHtml = btn.innerHTML;
        }
        const compact = btn.textContent.trim() === '🔊';
        if (state === 'loading') {
          btn.classList.add('loading');
          btn.textContent = compact ? '⏳' : '⏳ 加载';
        } else if (state === 'playing') {
          btn.classList.add('speaking');
          btn.textContent = compact ? '⏹' : '⏹ 停止';
        }
      }

      function pickBestSystemVoice(voices, langTarget) {
        if (!Array.isArray(voices) || !voices.length) return null;
        const targetLower = (langTarget || 'en-GB').replace(/_/g, '-').toLowerCase();
        const altLower = targetLower === 'en-gb' ? 'en-us' : 'en-gb';
        let best = null;
        let bestScore = -Infinity;
        for (const v of voices) {
          const lang = (v.lang || '').replace(/_/g, '-').toLowerCase();
          if (!(lang === 'en' || lang.startsWith('en-'))) continue;
          const name = v.name || '';
          let score = 0;
          if (lang === targetLower) score += 120;
          else if (lang === altLower) score += 80;
          else score += 30;
          if (/natural|neural|online|google/i.test(name)) score += 60;
          if (/enhanced|premium/i.test(name)) score += 50;
          if (/serena|daniel|arthur|martha|samantha|ava|allison|libby|sonia|ryan|jenny|aria/i.test(name)) score += 35;
          if (/compact/i.test(name)) score -= 15;
          if (/albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox/i.test(name)) score -= 60;
          if (score > bestScore) {
            bestScore = score;
            best = v;
          }
        }
        return best;
      }

      function stop() {
        speakSeq++;
        clearTimeout(speechTimer);
        clearTimeout(audioLoadTimer);
        window._activeUtterance = null;
        if (audioPlayer) {
          try {
            audioPlayer.pause();
            audioPlayer.onplaying = null;
            audioPlayer.onended = null;
            audioPlayer.onerror = null;
          } catch (e) {}
        }
        if ('speechSynthesis' in window) {
          try {
            if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
              window.speechSynthesis.cancel();
            }
          } catch (e) {}
        }
        if (activeSpeakingBtn) {
          setAudioBtnState(activeSpeakingBtn, 'idle');
          activeSpeakingBtn = null;
        }
        activeSpeakingState = 'idle';
      }

      function play(text, rateOrOpts) {
        const opts = (typeof rateOrOpts === 'number')
          ? { rate: rateOrOpts }
          : (rateOrOpts || {});
        const btn = opts.btn || null;
        const skipLabelSwap = Boolean(opts.skipLabelSwap);

        if (btn && btn === activeSpeakingBtn) {
          if (activeSpeakingState === 'loading') return false;
          if (activeSpeakingState === 'playing') {
            stop();
            return false;
          }
        }

        const cleanText = cleanSpeechText(text);
        if (!cleanText) return false;

        stop();
        const seq = speakSeq;
        const repeat = opts.repeat || 1;
        const langTarget = (opts.accent === 'en-US' || opts.accent === 'en-GB') ? opts.accent : DEFAULT_ACCENT;
        const accentCode = langTarget === 'en-US' ? 'us' : 'uk';
        const normKey = cleanText.toLowerCase();
        const audioRate = opts.rate ? opts.rate : 1.0;
        const ttsRate = opts.rate ? Math.max(0.55, Math.min(1.5, opts.rate)) : 0.92;
        const wordCount = cleanText.split(/\\s+/).filter(Boolean).length;
        const canTryYoudao = Boolean(audioPlayer) && navigator.onLine !== false && wordCount <= 3 && cleanText.length <= 45;
        const loadTimeoutMs = cleanText.length > 180 ? 4500 : 2500;

        activeSpeakingBtn = btn;

        function setVisual(state) {
          if (seq !== speakSeq) return;
          activeSpeakingState = state;
          if (btn) setAudioBtnState(btn, state, skipLabelSwap);
        }

        function finishSpeaking() {
          if (seq !== speakSeq) return;
          clearTimeout(speechTimer);
          clearTimeout(audioLoadTimer);
          window._activeUtterance = null;
          if (activeSpeakingBtn) {
            setAudioBtnState(activeSpeakingBtn, 'idle');
            activeSpeakingBtn = null;
          }
          activeSpeakingState = 'idle';
          if (typeof opts.onEnd === 'function') {
            try { opts.onEnd(); } catch (e) {}
          }
        }

        function playTtsFallback(remaining) {
          if (seq !== speakSeq) return;
          if (!('speechSynthesis' in window)) {
            finishSpeaking();
            if (typeof opts.onNotify === 'function') opts.onNotify('当前环境不支持语音朗读');
            return;
          }
          let wasBusy = false;
          try {
            wasBusy = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
            if (wasBusy) window.speechSynthesis.cancel();
            if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          } catch (e) {}

          const voice = pickBestSystemVoice(getCachedVoices(), langTarget);
          const chunks = splitLongSpeechChunks(cleanText, 150);

          function playChunk(chunkIdx) {
            if (seq !== speakSeq) return;
            const rawChunk = chunks[chunkIdx];
            if (!rawChunk) {
              if (remaining > 1) {
                speechTimer = setTimeout(() => playTtsFallback(remaining - 1), 580);
              } else {
                finishSpeaking();
              }
              return;
            }
            const spokenChunk = /\\s/.test(rawChunk) ? rawChunk : rawChunk + '.';
            const u = new SpeechSynthesisUtterance(spokenChunk);
            window._activeUtterance = u;
            if (voice) {
              u.voice = voice;
              u.lang = voice.lang || langTarget;
            } else {
              u.lang = langTarget;
            }
            u.rate = ttsRate;
            setVisual('playing');
            u.onstart = () => { if (seq === speakSeq) setVisual('playing'); };
            u.onend = () => {
              if (seq !== speakSeq) return;
              if (chunkIdx + 1 < chunks.length) playChunk(chunkIdx + 1);
              else if (remaining > 1) speechTimer = setTimeout(() => playTtsFallback(remaining - 1), 580);
              else finishSpeaking();
            };
            u.onerror = () => finishSpeaking();
            try {
              if (window.speechSynthesis.paused) window.speechSynthesis.resume();
              window.speechSynthesis.speak(u);
            } catch (e) {
              finishSpeaking();
            }
          }

          if (wasBusy) speechTimer = setTimeout(() => playChunk(0), 60);
          else playChunk(0);
        }

        function playAudioUrlOnce(audioSrc, remaining, onAbortFallback) {
          if (seq !== speakSeq || !audioPlayer) {
            onAbortFallback();
            return;
          }
          let started = false;
          let fallbackDone = false;
          const triggerFallback = () => {
            if (fallbackDone || seq !== speakSeq) return;
            fallbackDone = true;
            clearTimeout(audioLoadTimer);
            try {
              audioPlayer.pause();
              audioPlayer.onplaying = null;
              audioPlayer.onended = null;
              audioPlayer.onerror = null;
            } catch (e) {}
            onAbortFallback();
          };

          clearTimeout(audioLoadTimer);
          audioLoadTimer = setTimeout(() => {
            if (!started) triggerFallback();
          }, loadTimeoutMs);

          audioPlayer.onplaying = () => {
            started = true;
            clearTimeout(audioLoadTimer);
            if (seq !== speakSeq) return;
            try { audioPlayer.playbackRate = audioRate; } catch (e) {}
            setVisual('playing');
          };
          audioPlayer.onended = () => {
            clearTimeout(audioLoadTimer);
            if (seq !== speakSeq) return;
            if (remaining > 1) {
              speechTimer = setTimeout(() => playAudioUrlOnce(audioSrc, remaining - 1, onAbortFallback), 520);
            } else {
              finishSpeaking();
            }
          };
          audioPlayer.onerror = () => triggerFallback();

          try {
            audioPlayer.src = audioSrc;
            audioPlayer.defaultPlaybackRate = audioRate;
            audioPlayer.playbackRate = audioRate;
            const p = audioPlayer.play();
            if (p && typeof p.catch === 'function') {
              p.catch(err => {
                if (err && err.name === 'NotAllowedError' && opts.isAuto) {
                  finishSpeaking();
                  if (!autoPlayBlockedNotified && typeof opts.onNotify === 'function') {
                    autoPlayBlockedNotified = true;
                    opts.onNotify('🔇 请轻点一下「🔊 朗读」开启声音');
                  }
                } else {
                  triggerFallback();
                }
              });
            }
          } catch (e) {
            triggerFallback();
          }
        }

        const manifestHit = resolveManifestEntry(normKey, accentCode);
        const cachedUrl = manifestHit ? getCachedBlobUrl(manifestHit.manifestIdx + '|' + manifestHit.accent + '|' + normKey) : null;
        if (cachedUrl && audioPlayer) {
          setVisual('playing');
          playAudioUrlOnce(cachedUrl, repeat, () => playTtsFallback(repeat));
          return true;
        }

        setVisual('loading');
        const allManifestsReady = loadedManifests.every(Boolean);

        if (isHttpOrigin() && audioPlayer && (!allManifestsReady || manifestHit)) {
          let settled = false;
          const guardTimer = setTimeout(() => {
            if (settled || seq !== speakSeq) return;
            settled = true;
            if (canTryYoudao) {
              const accentType = accentCode === 'us' ? '2' : '1';
              playAudioUrlOnce(
                'https://dict.youdao.com/dictvoice?audio=' + encodeURIComponent(cleanText) + '&type=' + accentType,
                repeat,
                () => playTtsFallback(repeat)
              );
            } else {
              playTtsFallback(repeat);
            }
          }, loadTimeoutMs);

          fetchPackedAudioBlobUrl(normKey, accentCode).then(blobUrl => {
            if (settled || seq !== speakSeq) return;
            settled = true;
            clearTimeout(guardTimer);
            if (blobUrl) {
              playAudioUrlOnce(blobUrl, repeat, () => playTtsFallback(repeat));
            } else if (canTryYoudao) {
              const accentType = accentCode === 'us' ? '2' : '1';
              playAudioUrlOnce(
                'https://dict.youdao.com/dictvoice?audio=' + encodeURIComponent(cleanText) + '&type=' + accentType,
                repeat,
                () => playTtsFallback(repeat)
              );
            } else {
              playTtsFallback(repeat);
            }
          });
          return true;
        }

        if (canTryYoudao) {
          const accentType = accentCode === 'us' ? '2' : '1';
          playAudioUrlOnce(
            'https://dict.youdao.com/dictvoice?audio=' + encodeURIComponent(cleanText) + '&type=' + accentType,
            repeat,
            () => playTtsFallback(repeat)
          );
          return true;
        }

        playTtsFallback(repeat);
        return true;
      }

      function preload(text, preferredAccent) {
        if (!isHttpOrigin()) return;
        const cleanText = cleanSpeechText(text);
        if (!cleanText) return;
        const acc = (preferredAccent === 'en-US' || preferredAccent === 'us') ? 'us' : 'uk';
        fetchPackedAudioBlobUrl(cleanText.toLowerCase(), acc).catch(() => {});
      }

      window.IeltsAudio = { play, stop, preload, ensureManifests, cleanSpeechText };
    })();
  `;
}
