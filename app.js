(() => {
'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const LISTS = window.SHOTS;
const TOTAL = LISTS.me.length + LISTS.scene.length;

/* ---------- state (localStorage) ---------- */
const KEY = 'champ.v1';
const state = Object.assign({ spots: [], current: null, facing: 'environment', timer: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}'));
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const spot = () => state.spots.find((s) => s.id === state.current);
const prog = (s, mode) => s.progress[mode];

function newSpot(name, mode) {
  const s = {
    id: uid(), name: name || 'Spot ' + (state.spots.length + 1), created: Date.now(), note: '',
    mode, both: mode === 'both',
    progress: { me: { idx: 0, sub: 0, status: {} }, scene: { idx: 0, sub: 0, status: {} } }
  };
  if (mode === 'both') s.mode = 'me';
  state.spots.unshift(s); state.current = s.id; save();
  return s;
}

/* ---------- media storage (IndexedDB) ---------- */
let dbp;
function db() {
  return dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('champ', 2);
    r.onupgradeneeded = () => {
      if (r.result.objectStoreNames.contains('media')) return;
      const st = r.result.createObjectStore('media', { keyPath: 'id' }); st.createIndex('spot', 'spotId');
    };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); dbp = null; }; res(r.result); }; r.onerror = () => rej(r.error);
  }));
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('media', mode); const out = fn(t.objectStore('media'));
    t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error);
  });
}
const putMedia = (m) => tx('readwrite', (st) => st.put(m));
const mediaFor = (spotId) => tx('readonly', (st) => st.index('spot').getAll(spotId));
const delMedia = (ids) => tx('readwrite', (st) => ids.forEach((id) => st.delete(id)));

const albumOf = (tags) => tags.includes('Luxury') ? 'Luxury' : tags.includes('Dating') ? 'Dating' : 'Content';

/* ---------- screens ---------- */
function show(id) {
  ['home', 'shoot', 'recap'].forEach((s) => { $('#' + s).hidden = s !== id; });
  if (id === 'shoot') { startCam(); wake(true); } else { stopCam(); wake(false); }
  window.scrollTo(0, 0);
}

/* ---------- HOME ---------- */
function renderHome() {
  $('#today').textContent = new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  $('#spotName').value = '';
  $('#spotList').innerHTML = state.spots.length ? state.spots.map((s) => {
    const n = Object.keys(s.progress.me.status).length + Object.keys(s.progress.scene.status).length;
    const shot = [...Object.values(s.progress.me.status), ...Object.values(s.progress.scene.status)].filter((v) => v === 'shot').length;
    return `<button class="spot" data-spot="${s.id}"><span>${esc(s.name)}</span><span>${shot} shot · ${n} of ${TOTAL}</span></button>`;
  }).join('') : '<p class="muted small">No spots yet. Name one above and pick a list.</p>';
  show('home');
}
$$('[data-start]').forEach((b) => b.addEventListener('click', () => {
  newSpot($('#spotName').value.trim(), b.dataset.start);
  openShoot();
}));
$('#spotList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-spot]'); if (!b) return;
  state.current = b.dataset.spot; save(); openRecap();
});

/* ---------- SHOOT ---------- */
let kindOverride = null; // 'photo' | 'video' | null

function openShoot() { kindOverride = null; renderShoot(); show('shoot'); }

function cur() {
  const s = spot(), p = prog(s, s.mode), list = LISTS[s.mode];
  return { s, p, list, shot: list[p.idx], done: p.idx >= list.length };
}
function neededKind(shot, p) {
  if (!shot) return 'photo';
  if (shot.kind === 'both') return p.sub === 0 ? 'photo' : 'video';
  if (shot.kind === 'slowmo') return 'video';
  return shot.kind;
}
const activeKind = () => { const { shot, p } = cur(); return kindOverride || neededKind(shot, p); };

function renderShoot() {
  const { s, p, list, shot, done } = cur();
  document.documentElement.style.setProperty('--accent', s.mode === 'me' ? 'var(--pink)' : 'var(--gold)');
  $('#shootSpot').textContent = s.name;
  $$('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.mode === s.mode));
  $('#counter').textContent = done ? 'Done' : `${p.idx + 1} / ${list.length}`;
  $('#dots').innerHTML = list.map((x, i) =>
    `<button data-jump="${i}" class="${i === p.idx ? 'cur' : p.status[i] || ''}" aria-label="Go to ${esc(x.name)}"><i></i></button>`).join('');

  $('#card').hidden = done; $('#controls').hidden = done; $('#donePanel').hidden = !done;
  if (done) {
    const v = Object.values(p.status);
    $('#doneSummary').textContent = `${v.filter((x) => x === 'shot').length} shot, ${v.filter((x) => x === 'skip').length} skipped.`;
    $('#redoSkipped').hidden = !v.includes('skip');
    $('#switchList').textContent = s.mode === 'me' ? 'Now run the shot list' : 'Now run photos of me';
    $('#fmt').textContent = 'Done'; $('#anon').hidden = true;
    return;
  }
  const k = activeKind();
  $('#badge').textContent = shot.code;
  $('#shotName').textContent = shot.name + (shot.kind === 'both' ? (p.sub === 0 ? ' · photo' : ' · now video') : '');
  $('#shotDir').textContent = shot.kind === 'slowmo' ? shot.dir + ' Tap Native for slow-mo.' : shot.dir;
  $('#tags').innerHTML = shot.tags.map((t) => `<span class="tag ${t}">${t}</span>`).join('');
  $('#fmt').textContent = shot.kind === 'slowmo' ? 'Slow-mo · use Native' : k === 'video' ? `Video · ${shot.secs || 10}s` : 'Photo';
  $('#anon').hidden = !shot.anon;
  $$('.kind [data-kind]').forEach((b) => b.classList.toggle('on', b.dataset.kind === k));
  $('#native').classList.toggle('on', shot.kind === 'slowmo');
  $('#shutter').classList.toggle('video', k === 'video');
  $('#back').disabled = p.idx === 0 && p.sub === 0;
}

function advance(mark) {
  const { s, p, shot } = cur();
  if (mark === 'shot' && shot.kind === 'both' && p.sub === 0 && !kindOverride) { p.sub = 1; save(); renderShoot(); return; }
  p.status[p.idx] = mark; p.idx += 1; p.sub = 0; kindOverride = null;
  if (p.idx >= LISTS[s.mode].length && s.both && s.mode === 'me' && prog(s, 'scene').idx === 0) s.mode = 'scene';
  save(); renderShoot();
}

$('#skip').addEventListener('click', () => advance('skip'));
$('#back').addEventListener('click', () => {
  const { p } = cur(); kindOverride = null;
  if (p.sub) p.sub = 0; else p.idx = Math.max(0, p.idx - 1);
  save(); renderShoot();
});
$('#dots').addEventListener('click', (e) => {
  const b = e.target.closest('[data-jump]'); if (!b || busy) return;
  const { p } = cur(); p.idx = +b.dataset.jump; p.sub = 0; kindOverride = null; save(); renderShoot();
});
$$('.seg button').forEach((b) => b.addEventListener('click', () => {
  if (busy) return; spot().mode = b.dataset.mode; kindOverride = null; save(); renderShoot();
}));
$$('.kind [data-kind]').forEach((b) => b.addEventListener('click', () => { kindOverride = b.dataset.kind; renderShoot(); }));
$('#exitShoot').addEventListener('click', () => { if (!busy) openRecap(); });
$('#toRecap').addEventListener('click', openRecap);
$('#switchList').addEventListener('click', () => { const s = spot(); s.mode = s.mode === 'me' ? 'scene' : 'me'; save(); renderShoot(); });
$('#redoSkipped').addEventListener('click', () => {
  const { p } = cur(); const i = Object.keys(p.status).map(Number).sort((a, b) => a - b).find((k) => p.status[k] === 'skip');
  p.idx = i ?? 0; p.sub = 0; save(); renderShoot();
});

/* ---------- camera ---------- */
let stream = null, rec = null, busy = false;
const vid = $('#vid');

function camMsg(t) { $('#camMsg').hidden = !t; $('#camMsg').textContent = t || ''; }

async function startCam() {
  if (stream) return;
  if (!navigator.mediaDevices?.getUserMedia) { camMsg('Live camera needs the app opened over https. Use Native for now.'); return; }
  camMsg('Starting camera...');
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: state.facing, width: { ideal: 3840 }, height: { ideal: 2160 } },
      audio: true
    });
  } catch (e) {
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: state.facing }, audio: false }); }
    catch (e2) { camMsg('No camera access. Allow camera in Settings > Safari, or tap Native.'); return; }
  }
  if ($('#shoot').hidden) { stopCam(); return; }
  vid.srcObject = stream; vid.classList.toggle('mirror', state.facing === 'user');
  try { await vid.play(); } catch (e) { /* autoplay muted should work */ }
  camMsg('');
}
function stopCam() {
  if (rec && rec.state === 'recording') rec.stop();
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null; vid.srcObject = null;
}
$('#flip').addEventListener('click', () => {
  if (busy) return;
  state.facing = state.facing === 'user' ? 'environment' : 'user'; save(); stopCam(); startCam();
});
function renderTimer() { $('#timer').textContent = state.timer + 's'; $('#timer').classList.toggle('on', state.timer > 0); }
$('#timer').addEventListener('click', () => { state.timer = { 0: 3, 3: 10, 10: 0 }[state.timer]; save(); renderTimer(); });
renderTimer();

let wl = null;
async function wake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); }
    if (!on && wl) { await wl.release(); wl = null; }
  } catch (e) { /* not supported */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !$('#shoot').hidden) { startCam(); wake(true); }
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function countdown() {
  for (let n = state.timer; n > 0; n--) { $('#countdown').hidden = false; $('#countdown').textContent = n; await sleep(1000); }
  $('#countdown').hidden = true;
}
function flash() { const f = $('#flash'); f.classList.add('go'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('go'))); }

async function store(blob, type, mime) {
  const { s, p, shot } = cur();
  await putMedia({
    id: uid(), spotId: s.id, mode: s.mode, idx: p.idx, code: shot.code, name: shot.name,
    album: albumOf(shot.tags), type, mime: mime || blob.type, blob, created: Date.now(), saved: false
  });
}

async function takePhoto() {
  const w = vid.videoWidth, h = vid.videoHeight; if (!w) return false;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(vid, 0, 0, w, h);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.95));
  flash(); await store(blob, 'photo', 'image/jpeg'); return true;
}

function pickMime() {
  if (!window.MediaRecorder) return null;
  for (const m of ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']) if (MediaRecorder.isTypeSupported(m)) return m;
  return '';
}
function recordVideo(secs) {
  return new Promise((resolve) => {
    const mime = pickMime(); if (mime === null) { resolve(false); return; }
    const chunks = [];
    rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 16000000 } : undefined);
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      clearInterval(tick); $('#recDot').hidden = true; $('#shutter').classList.remove('recording');
      const type = rec.mimeType || mime || 'video/mp4'; rec = null;
      if (!chunks.length) { resolve(false); return; }
      await store(new Blob(chunks, { type }), 'video', type); resolve(true);
    };
    let left = secs;
    $('#recDot').hidden = false; $('#recDot').textContent = 'REC ' + left + 's'; $('#shutter').classList.add('recording');
    const tick = setInterval(() => { left--; $('#recDot').textContent = 'REC ' + left + 's'; if (left <= 0 && rec) rec.stop(); }, 1000);
    rec.start(1000);
  });
}

$('#shutter').addEventListener('click', async () => {
  if (rec && rec.state === 'recording') { rec.stop(); return; } // stop early
  if (busy) return;
  if (!stream) { camMsg('Camera not ready. Tap Native to use the iPhone camera.'); return; }
  busy = true;
  try {
    await countdown();
    const { shot } = cur();
    const ok = activeKind() === 'video' ? await recordVideo(shot.secs || 10) : await takePhoto();
    if (ok) advance('shot');
  } finally { busy = false; }
});

/* Native iPhone camera: full quality, slow-mo, portrait mode etc. */
$('#native').addEventListener('click', () => {
  if (busy) return;
  const input = activeKind() === 'video' ? $('#nativeVideo') : $('#nativePhoto');
  input.capture = state.facing === 'user' ? 'user' : 'environment';
  stopCam(); input.value = ''; input.click();
});
async function stripMeta(file) {
  // Re-encode through a canvas: drops EXIF, GPS and device info.
  const bmp = await createImageBitmap(file);
  const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
  c.getContext('2d').drawImage(bmp, 0, 0);
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.95));
}
['#nativePhoto', '#nativeVideo'].forEach((sel) => $(sel).addEventListener('change', async (e) => {
  const f = e.target.files[0]; startCam(); if (!f) return;
  const { shot } = cur(); const isVid = f.type.startsWith('video');
  let blob = f;
  if (!isVid && shot.anon) { try { blob = await stripMeta(f); } catch (err) { blob = f; } }
  await store(blob, isVid ? 'video' : 'photo', blob.type || f.type);
  flash(); advance('shot');
}));
['#nativePhoto', '#nativeVideo'].forEach((sel) => $(sel).addEventListener('cancel', () => startCam()));
window.addEventListener('focus', () => { if (!$('#shoot').hidden && !stream) startCam(); });

/* ---------- RECAP ---------- */
let urls = [];
async function openRecap() {
  const s = spot(); if (!s) { renderHome(); return; }
  show('recap');
  urls.forEach(URL.revokeObjectURL); urls = [];
  const media = (await mediaFor(s.id)).sort((a, b) => a.created - b.created);
  const st = [...Object.values(s.progress.me.status), ...Object.values(s.progress.scene.status)];
  $('#recapName').textContent = s.name;
  $('#recapStats').textContent = `${media.length} files · ${st.filter((x) => x === 'shot').length} shots done · ${st.filter((x) => x === 'skip').length} skipped`;

  const skipped = [];
  ['me', 'scene'].forEach((m) => Object.entries(s.progress[m].status).forEach(([i, v]) => { if (v === 'skip') skipped.push(LISTS[m][i].code); }));
  $('#thumbs').innerHTML = media.map((m) => {
    const u = URL.createObjectURL(m.blob); urls.push(u);
    const el = m.type === 'video' ? `<video src="${u}#t=0.1" muted playsinline preload="metadata"></video>` : `<img src="${u}" alt="">`;
    return `<div class="thumb">${el}<b>${esc(m.code)}${m.type === 'video' ? ' ▶' : ''}</b></div>`;
  }).join('') + skipped.map((c) => `<div class="thumb skip">${esc(c)}</div>`).join('');

  const groups = { Dating: 'var(--pink)', Luxury: 'var(--lux)', Content: 'var(--blue)' };
  $('#albums').innerHTML = Object.entries(groups).map(([a, col]) => {
    const items = media.filter((m) => m.album === a), unsaved = items.filter((m) => !m.saved).length;
    const label = a === 'Luxury' ? 'Luxury · no location' : a === 'Content' ? 'Content and b-roll' : 'Dating';
    return `<div class="album"><span class="row"><i style="background:${col}"></i>${label} · ${items.length}</span>
      <button data-album="${a}" ${items.length ? '' : 'disabled'}>${!items.length ? 'None' : unsaved ? 'Save ' + unsaved : 'Saved'}</button></div>`;
  }).join('');
  $('#feelNote').value = s.note || '';
}

const fileName = (m, s, n) => {
  const d = new Date(m.created), stamp = d.toISOString().slice(0, 10);
  const ext = m.type === 'photo' ? 'jpg' : (m.mime || '').includes('webm') ? 'webm' : (m.mime || '').includes('quicktime') ? 'mov' : 'mp4';
  // Luxury files never carry the spot name, so nothing points to a place.
  const base = m.album === 'Luxury' ? `lux_${stamp}_${n}` : `${s.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}_${m.code}_${n}`;
  return base + '.' + ext;
};

$('#albums').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-album]'); if (!b) return;
  const s = spot(); const all = await mediaFor(s.id);
  let items = all.filter((m) => m.album === b.dataset.album);
  if (items.some((m) => !m.saved)) items = items.filter((m) => !m.saved);
  const files = items.map((m, i) => new File([m.blob], fileName(m, s, i + 1), { type: m.mime || m.blob.type }));
  try {
    if (navigator.canShare && navigator.canShare({ files })) {
      await navigator.share({ files });
    } else {
      for (const f of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); await sleep(400); }
    }
    for (const m of items) { m.saved = true; await putMedia(m); }
  } catch (err) { if (err.name !== 'AbortError') alert('Could not save: ' + err.message); }
  openRecap();
});
$('#feelNote').addEventListener('input', (e) => { spot().note = e.target.value; save(); });
$('#keepShooting').addEventListener('click', openShoot);
$('#recapHome').addEventListener('click', renderHome);
$('#nextSpot').addEventListener('click', () => { renderHome(); $('#spotName').focus(); });
$('#clearSpot').addEventListener('click', async () => {
  const s = spot(); const media = await mediaFor(s.id); const unsaved = media.filter((m) => !m.saved).length;
  const msg = unsaved ? `${unsaved} files are not saved to Photos yet. Delete them from the app anyway? This can't be undone.` : `Delete ${media.length} saved files from the app to free space? Your Photos copies stay.`;
  if (!media.length || !confirm(msg)) return;
  await delMedia(media.map((m) => m.id)); openRecap();
});

/* ---------- boot ---------- */
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
renderHome();
})();
