/* RiftVault Phase 1 scanner. Local camera frames; no image uploads. */
(function(root) {
  'use strict';
  const $ = id => document.getElementById(id);
  const normalize = value => String(value || '').trim().replace(/\s+/g, ' ');
  function parseCard(text) {
    const lines = String(text || '').split(/\r?\n/).map(normalize).filter(Boolean);
    const combined = lines.join(' ');
    const code = (combined.match(/\b(?:[A-Z]{2,5}[- ]?)?0*(\d{1,3})\s*\/\s*\d{2,3}\b/i) ||
                  combined.match(/\b(?:VENDETTA|VEND)[- ]?0*(\d{1,3})\b/i) ||
                  combined.match(/\b0*(\d{3})\b/));
    const name = lines.find(line => /twilight\s+shroud/i.test(line)) ? 'Twilight Shroud' :
      lines.find(line => /^[a-z][a-z ',:’\-]{3,40}$/i.test(line) &&
        !/^(unit|spell|legend|battlefield|action|reaction|rarity|common|uncommon|rare|epic|vendetta)$/i.test(line)) || '';
    return { name, code: code ? code[1].padStart(3, '0') : '', raw: String(text || '') };
  }
  let worker, stream, timer, busy = false, suspended = false, lastText = '';
  function message(value) { if ($('scan-status')) $('scan-status').textContent = value; }
  async function loadWorker() {
    if (worker) return worker;
    if (!root.Tesseract) {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
        s.onload = resolve; s.onerror = () => reject(new Error('OCR download unavailable'));
        document.head.append(s);
      });
    }
    worker = await root.Tesseract.createWorker('eng');
    return worker;
  }
  function showCandidate(result) {
    $('scan-name').value = result.name;
    $('scan-code').value = result.code;
    $('scan-raw').value = result.raw;
    $('scan-confirm').disabled = !result.name;
    message(result.name ? 'Review the card name and number before adding.' : 'Could not identify the name. Type it manually to confirm.');
  }
  async function recognize(source) {
    if (busy || suspended) return;
    busy = true;
    try {
      message('Recognizing card locally…');
      const w = await loadWorker();
      const result = await w.recognize(source);
      lastText = result.data.text || '';
      showCandidate(parseCard(lastText));
      suspended = true; // Never automatically add an OCR guess.
    } catch (error) {
      message('Recognition failed: ' + error.message + '. Manual entry is available.');
      suspended = true;
    } finally { busy = false; }
  }
  async function capture() {
    const video = $('scan-video');
    if (!stream || !video || !video.videoWidth || busy || suspended) return;
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(1200, video.videoWidth);
    canvas.height = Math.round(video.videoHeight * canvas.width / video.videoWidth);
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    await recognize(canvas);
  }
  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    if (stream) { stream.getTracks().forEach(track => track.stop()); stream = null; }
    const video = $('scan-video');
    if (video) video.srcObject = null;
    suspended = false;
    message('Camera stopped.');
  }
  async function start() {
    stop();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      message('Camera requires HTTPS or localhost and browser permission. Use an image instead.');
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      const video = $('scan-video');
      video.srcObject = stream;
      await video.play();
      suspended = false;
      message('Camera ready. Hold one card steady inside the frame.');
      timer = setInterval(capture, 2800);
      await capture();
    } catch (error) {
      stop();
      message('Camera unavailable: ' + error.message + '. You can select a photo instead.');
    }
  }
  function next() {
    suspended = false;
    $('scan-name').value = '';
    $('scan-code').value = '';
    $('scan-raw').value = '';
    $('scan-confirm').disabled = true;
    message(stream ? 'Ready for the next card.' : 'Choose a photo or start the camera.');
  }
  function confirm() {
    const name = normalize($('scan-name').value);
    const code = normalize($('scan-code').value);
    if (!name) { message('Enter or correct the card name first.'); return; }
    if (typeof root.add !== 'function') { message('Collection is not ready.'); return; }
    root.add(name, code, null, code);
    next();
    message('Added ' + name + (code ? ' #' + code : '') + '. Ready for the next card.');
  }
  function init() {
    if (!$('scan-start')) return;
    $('scan-start').addEventListener('click', start);
    $('scan-stop').addEventListener('click', stop);
    $('scan-next').addEventListener('click', next);
    $('scan-confirm').addEventListener('click', confirm);
    $('scan-name').addEventListener('input', () => { $('scan-confirm').disabled = !normalize($('scan-name').value); });
    $('scan-photo').addEventListener('change', event => {
      const file = event.target.files && event.target.files[0];
      if (file) { suspended = false; recognize(file); event.target.value = ''; }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
    const section = $('scan');
    new MutationObserver(() => { if (section.hidden && stream) stop(); }).observe(section, { attributes: true, attributeFilter: ['hidden'] });
  }
  root.RiftVaultScanner = { parseCard, start, stop, next };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
