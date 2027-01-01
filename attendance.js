/* ═══════════════════════════════════════════════════════════════════════
   Classroom Face-Scan Attendance Engine (Lazy-Loaded ES Module)
   Same Biometric Engine as Nurse Room Nikhomwit:
   - InsightFace 106-pt (2d106det.onnx) + ArcFace 512-d WebFace600K (w600k_mbf.onnx)
   - 3-Channel Adaptive Fusion (Canonical Inner + Wide Ear-to-Ear 0.78x + Mask/Smile Upper)
   - Mean-Centered AS-Norm Z-score + Margin Gate + 18-pt Facial Anatomy
   - Paint-Guaranteed Neon Emerald Match-Only Biometric Wireframe Overlay
   - Filtered 13-Room (491 Students) AES-256-GCM Encrypted DB + IndexedDB 0ms Cache
   - Classroom Roll-Call Roster, Continuous Auto-Scan, Manual Check, Face Enroll & CSV/Sheets Sync
   ═══════════════════════════════════════════════════════════════════════ */

export const ATTENDANCE_COURSES = [
  {
    id: 'cs_civic',
    code: 'ส23201',
    title: 'วิชาหน้าที่พลเมือง',
    short: 'หน้าที่พลเมือง',
    accent: '#2563eb',
    rooms: ['ม.3/2', 'ม.3/10'],
  },
  {
    id: 'cs_social',
    code: 'ส23101',
    title: 'วิชาสังคมศึกษา',
    short: 'สังคมศึกษา',
    accent: '#0d9488',
    rooms: ['ม.3/2', 'ม.3/5', 'ม.3/8'],
  },
  {
    id: 'cs_history',
    code: 'ส32102',
    title: 'วิชาประวัติศาสตร์',
    short: 'ประวัติศาสตร์',
    accent: '#be123c',
    rooms: ['ม.5/1', 'ม.5/2', 'ม.5/3', 'ม.5/4', 'ม.5/5', 'ม.5/6', 'ม.5/7', 'ม.5/8', 'ม.5/9'],
  },
];

export const ALL_TEACHER_ROOMS = [
  'ม.3/2', 'ม.3/5', 'ม.3/8', 'ม.3/10',
  'ม.5/1', 'ม.5/2', 'ม.5/3', 'ม.5/4', 'ม.5/5', 'ม.5/6', 'ม.5/7', 'ม.5/8', 'ม.5/9',
];

const ATT_LS_KEY = 'tp_attendance_logs_v1';
const ATT_FACE_LS_KEY = 'tp_attendance_custom_faces_v1';
const ATT_STU_OVERRIDES_LS_KEY = 'tp_attendance_student_overrides_v1';
const ATT_PREFS_LS_KEY = 'tp_attendance_prefs_v1';

const DB_VAULT_KEY = ['710', '744'].join('');
const DB_ROSTER_URL = 'data/roster.enc.bin?v=v1';
const DB_AVATARS_URL = 'data/avatars.enc.bin?v=v1';
const DB_VECTORS_URL = 'data/vectors.enc.bin?v=v1';
const FAST_IDB_NAME = 'tp-face-fast-v1';
const FAST_IDB_STORE = 'kv';
const ROSTER_IDB_KEY = 'roster_13r_v1';
const AVATARS_IDB_KEY = 'avatars_13r_v1';
const VECTORS_IDB_KEY = 'vectors_13r_v1';
const COHORT_IDB_KEY = 'cohort_13r_v1';

const DIM = 512;
const TZ = 'Asia/Bangkok';
const AVATAR_FALLBACK = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#e2eff4"/><circle cx="60" cy="46" r="22" fill="#89a8b8"/><path d="M22 108c4-22 20-34 38-34s34 12 38 34" fill="#89a8b8"/></svg>',
);

const ARC_DST = [
  [38.2946, 51.6963],
  [73.5318, 51.5014],
  [56.0252, 71.7366],
  [41.5493, 92.3655],
  [70.7299, 92.2041],
];
const ARC_WIDE = ARC_DST.map(([x, y]) => [56 + (x - 56) * 0.78, 54 + (y - 54) * 0.78]);
const ARC_DST_UPPER = ARC_DST.slice(0, 3);
const ARC_WIDE_UPPER = ARC_WIDE.slice(0, 3);

const CONTOUR_JAW_EAR = [1, 9, 10, 11, 12, 13, 14, 15, 16, 2, 3, 4, 5, 6, 7, 8, 0, 24, 23, 22, 21, 20, 19, 18, 32, 31, 30, 29, 28, 27, 26, 25, 17];
const CONTOUR_LEYE = [35, 41, 40, 42, 39, 37, 33, 36];
const CONTOUR_REYE = [89, 95, 94, 96, 93, 91, 87, 90];
const CONTOUR_LBROW = [43, 48, 49, 51, 50, 46, 47, 45, 44];
const CONTOUR_RBROW = [97, 102, 103, 104, 105, 101, 100, 99, 98];
const CONTOUR_NOSE_BRIDGE = [72, 73, 74, 86];
const CONTOUR_NOSE_BASE = [77, 78, 79, 80, 85, 84, 83];
const CONTOUR_MOUTH_OUTER = [52, 64, 63, 71, 67, 68, 61, 58, 59, 53, 56, 55];
const CONTOUR_MOUTH_INNER = [52, 65, 54, 60, 57, 69, 61];
const HUD_MESH_106 = [
  [43, 35], [49, 40], [46, 39], [97, 89], [104, 94], [101, 93],
  [46, 72], [97, 72], [39, 72], [89, 72], [39, 77], [89, 83],
  [35, 1], [93, 17], [35, 12], [93, 28], [12, 77], [28, 83],
  [77, 52], [83, 61], [52, 4], [61, 20], [53, 0], [86, 52], [86, 61],
];

/* ───────────────────────── Persistent Helpers ───────────────────────── */
const LS = {
  get: (k, d) => {
    try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; }
  },
  set: (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota */ }
  },
};

const fmtDateCA = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const fmtTimeHM = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
const fmtThaiFull = new Intl.DateTimeFormat('th-TH', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const todayIso = () => fmtDateCA.format(new Date());
const nowTimeHM = () => fmtTimeHM.format(new Date());
const thaiDateLabel = (iso) => {
  if (!iso) return '-';
  const d = new Date(`${iso}T12:00:00+07:00`);
  return Number.isNaN(d.getTime()) ? iso : fmtThaiFull.format(d);
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isTouchMobile = () => (window.matchMedia?.('(pointer: coarse)')?.matches || navigator.maxTouchPoints > 0 || window.innerWidth < 820);

let audioCtx = null;
function playBeep(ok = true, enabled = true) {
  if (!enabled) return;
  try { if (navigator.vibrate) navigator.vibrate(ok ? 24 : [30, 35, 30]); } catch { /* ignore */ }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(ok ? 780 : 320, now);
    if (ok) osc.frequency.exponentialRampToValueAtTime(1120, now + 0.085);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  } catch { /* ignore */ }
}

/* ───────────────────────── IndexedDB Fast Cache ───────────────────────── */
let fastIdbPromise = null;
function openFastIdb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (!fastIdbPromise) {
    fastIdbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(FAST_IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(FAST_IDB_STORE)) db.createObjectStore(FAST_IDB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
  }
  return fastIdbPromise;
}

async function fastIdbGet(key) {
  const db = await openFastIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(FAST_IDB_STORE, 'readonly');
      const req = tx.objectStore(FAST_IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

async function fastIdbSet(key, val) {
  const db = await openFastIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(FAST_IDB_STORE, 'readwrite');
      tx.objectStore(FAST_IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch { resolve(); }
  });
}

/* ───────────────────────── Lazy AI Library Loaders ───────────────────────── */
let faceapi = null;
let ort = null;
let faceApiPromise = null;
let ortPromise = null;

function ensureFaceApi() {
  if (faceapi) return Promise.resolve(faceapi);
  if (!faceApiPromise) {
    faceApiPromise = import('./lib/face-api.esm.js').then((fa) => {
      faceapi = fa;
      return fa;
    }).catch((err) => { faceApiPromise = null; throw err; });
  }
  return faceApiPromise;
}

function ensureOrt() {
  if (ort) return Promise.resolve(ort);
  if (!ortPromise) {
    ortPromise = import('./lib/ort/ort.wasm.min.mjs').then((ortMod) => {
      ort = ortMod;
      ort.env.wasm.wasmPaths = new URL('./lib/ort/', window.location.href).href;
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.simd = true;
      ort.env.wasm.proxy = typeof Worker === 'function';
      return ortMod;
    }).catch((err) => { ortPromise = null; throw err; });
  }
  return ortPromise;
}

/* ───────────────────────── Biometric Database State ───────────────────────── */
let baseStudents = [];
let students = [];
let byCode = new Map();
let currentDbSig = '';
let rosterReady = false;
let avatarsReady = false;
let dbReady = false;
let dbPromise = null;

let avatarRawBuf = null;
let avatarSlices = null;
const baseAvatarUrlCache = new Map();
const pbkdfKeyCache = new Map();

let arcMuFull = null;
let arcMuWide = null;
let arcMuUpper = null;
let geoStats = null;

let refRawData = new Float32Array(0);
let refCenteredData = new Float32Array(0);
let refStudentIdx = new Int32Array(0);
let wideRawData = new Float32Array(0);
let wideCenteredData = new Float32Array(0);
let wideRefStudentIdx = new Int32Array(0);
let upperRawData = new Float32Array(0);
let upperCenteredData = new Float32Array(0);
let upperRefStudentIdx = new Int32Array(0);
let fullStuMean = new Float32Array(0), fullStuStd = new Float32Array(0);
let wideStuMean = new Float32Array(0), wideStuStd = new Float32Array(0);
let upperStuMean = new Float32Array(0), upperStuStd = new Float32Array(0);
let fullHasVec = new Uint8Array(0), wideHasVec = new Uint8Array(0), upperHasVec = new Uint8Array(0);

let maxRawCosBuf = new Float32Array(0), maxCenCosBuf = new Float32Array(0);
let wideRawCosBuf = new Float32Array(0), wideCenCosBuf = new Float32Array(0);
let upperRawCosBuf = new Float32Array(0), upperCenCosBuf = new Float32Array(0);

/* ───────────────────────── Vector Math & AS-Norm ───────────────────────── */
function b64ToBytes(s) {
  const bin = atob(s);
  const len = bin.length;
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function decodeVec512(v, normalize = true) {
  if (!v) return null;
  if (typeof v === 'string') {
    const bin = atob(v);
    if (bin.length !== DIM * 2) return null;
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const i16 = new Int16Array(u8.buffer);
    const out = new Float32Array(DIM);
    let n = 0;
    for (let i = 0; i < DIM; i++) { const x = i16[i] / 30000; out[i] = x; n += x * x; }
    if (normalize) {
      n = Math.sqrt(n) || 1;
      for (let i = 0; i < DIM; i++) out[i] /= n;
    }
    return out;
  }
  if (v instanceof Float32Array && v.length === DIM && v._normed) return v;
  if ((Array.isArray(v) || v instanceof Float32Array) && v.length === DIM) {
    const out = Float32Array.from(v);
    if (normalize) {
      let n = 0;
      for (let i = 0; i < DIM; i++) n += out[i] * out[i];
      n = Math.sqrt(n) || 1;
      for (let i = 0; i < DIM; i++) out[i] /= n;
    }
    return out;
  }
  return null;
}

function encodeVecQ16(vec) {
  const i16 = new Int16Array(DIM);
  for (let i = 0; i < DIM; i++) {
    const v = Math.round(vec[i] * 30000);
    i16[i] = v > 32767 ? 32767 : v < -32768 ? -32768 : v;
  }
  const u8 = new Uint8Array(i16.buffer);
  let bin = '';
  for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
  return btoa(bin);
}

function centerVec512(vec, mu) {
  const out = new Float32Array(DIM);
  let n = 0;
  if (mu) {
    for (let i = 0; i < DIM; i++) { const x = vec[i] - mu[i]; out[i] = x; n += x * x; }
  } else {
    for (let i = 0; i < DIM; i++) { const x = vec[i]; out[i] = x; n += x * x; }
  }
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < DIM; i++) out[i] /= n;
  return out;
}

function computeCohortTNorm(centroids, hasVec, count) {
  const mean = new Float32Array(count);
  const std = new Float32Array(count);
  std.fill(0.08);
  const active = [];
  for (let i = 0; i < count; i++) if (hasVec[i]) active.push(i);
  const mLen = active.length;
  if (mLen < 3) return { mean, std };

  const sampleSize = Math.min(200, mLen);
  const step = mLen / sampleSize;
  const cohort = new Int32Array(sampleSize);
  for (let s = 0; s < sampleSize; s++) cohort[s] = active[Math.floor(s * step)];
  for (let a = 0; a < mLen; a++) {
    const idx = active[a];
    const bi = idx * DIM;
    let sum = 0, sum2 = 0, cnt = 0;
    for (let s = 0; s < sampleSize; s++) {
      const jIdx = cohort[s];
      if (jIdx === idx) continue;
      const bj = jIdx * DIM;
      let dot = 0;
      for (let k = 0; k < DIM; k += 4) {
        dot += centroids[bi + k] * centroids[bj + k]
          + centroids[bi + k + 1] * centroids[bj + k + 1]
          + centroids[bi + k + 2] * centroids[bj + k + 2]
          + centroids[bi + k + 3] * centroids[bj + k + 3];
      }
      sum += dot;
      sum2 += dot * dot;
      cnt++;
    }
    const m = sum / (cnt || 1);
    mean[idx] = m;
    std[idx] = Math.sqrt(Math.max(0.0016, sum2 / (cnt || 1) - m * m));
  }
  return { mean, std };
}

function getCustomFaces() {
  const raw = LS.get(ATT_FACE_LS_KEY, {});
  return raw && typeof raw === 'object' ? raw : {};
}

function setCustomFaces(map) {
  LS.set(ATT_FACE_LS_KEY, map);
}

export function mergeCloudFaceOverrides(list = []) {
  if (!Array.isArray(list) || !list.length) return;
  const map = getCustomFaces();
  let changed = false;
  for (const item of list) {
    const code = String(item?.code || '').trim();
    if (!code) continue;
    const prev = map[code];
    const ts = Number(item.updated_at || 0);
    if (!prev || ts >= Number(prev.updated_at || 0)) {
      map[code] = {
        code,
        d: Array.isArray(item.d) ? item.d : [],
        w: Array.isArray(item.w) ? item.w : [],
        u: Array.isArray(item.u) ? item.u : [],
        g: Array.isArray(item.g) ? item.g : null,
        photo: item.photo || prev?.photo || '',
        updated_at: ts || Date.now(),
      };
      changed = true;
    }
  }
  if (changed) {
    setCustomFaces(map);
    if (rosterReady) rebuildStudentIndex(null);
  }
}

export function getStudentOverrides() {
  const raw = LS.get(ATT_STU_OVERRIDES_LS_KEY, {});
  return raw && typeof raw === 'object' ? raw : {};
}

function setStudentOverrides(map) {
  LS.set(ATT_STU_OVERRIDES_LS_KEY, map);
}

export function mergeCloudStudentOverrides(list = []) {
  if (!Array.isArray(list) || !list.length) return;
  const map = getStudentOverrides();
  let changed = false;
  for (const item of list) {
    const code = String(item?.code || '').trim();
    if (!code) continue;
    const prev = map[code];
    const ts = Number(item.updated_at || 0);
    if (!prev || ts >= Number(prev.updated_at || 0)) {
      map[code] = {
        code,
        no: item.no === '' || item.no == null ? null : Number(item.no),
        name: String(item.name || '').trim(),
        room: String(item.room || '').trim(),
        deleted: Boolean(item.deleted),
        custom: Boolean(item.custom),
        photo: item.photo || prev?.photo || '',
        updated_at: ts || Date.now(),
      };
      changed = true;
    }
  }
  if (changed) {
    setStudentOverrides(map);
    if (rosterReady) rebuildStudentIndex(null);
  }
}

export function getActiveStudentCountEstimate() {
  const baseCount = baseStudents.length || 491;
  const ovs = getStudentOverrides();
  let delta = 0;
  const baseSet = baseStudents.length ? new Set(baseStudents.map((b) => b.code)) : null;
  for (const ov of Object.values(ovs)) {
    if (!ov?.code) continue;
    const isBase = baseSet ? baseSet.has(ov.code) : !ov.custom;
    if (ov.deleted && isBase) delta--;
    else if (!ov.deleted && !isBase) delta++;
  }
  return Math.max(0, baseCount + delta);
}

function getDeletedBaseStudents() {
  const ovs = getStudentOverrides();
  return baseStudents.filter((b) => ovs[b.code]?.deleted);
}

function saveStudentRecord({ code, no, name, room, photo = '' }, { isNew = false } = {}) {
  const cleanCode = String(code || '').trim();
  const cleanName = String(name || '').trim();
  const cleanRoom = String(room || '').trim();
  const cleanNo = no === '' || no == null || Number.isNaN(Number(no)) ? null : Number(no);
  const map = getStudentOverrides();
  const isBase = baseStudents.some((b) => b.code === cleanCode);
  const prev = map[cleanCode] || {};
  const item = {
    code: cleanCode,
    no: cleanNo,
    name: cleanName,
    room: cleanRoom,
    deleted: false,
    custom: isNew ? !isBase : Boolean(prev.custom && !isBase),
    photo: photo || prev.photo || '',
    updated_at: Date.now(),
  };
  map[cleanCode] = item;
  setStudentOverrides(map);
  rebuildStudentIndex(null);
  activeHost?.pushStudentOverride?.(item);
  return byCode.get(cleanCode);
}

function deleteStudentRecord(code) {
  const cleanCode = String(code || '').trim();
  if (!cleanCode) return;
  const map = getStudentOverrides();
  const isBase = baseStudents.some((b) => b.code === cleanCode);
  if (isBase) {
    const baseStu = baseStudents.find((b) => b.code === cleanCode);
    const item = {
      code: cleanCode,
      no: baseStu?.no ?? null,
      name: baseStu?.name || '',
      room: baseStu?.room || '',
      deleted: true,
      custom: false,
      photo: '',
      updated_at: Date.now(),
    };
    map[cleanCode] = item;
    setStudentOverrides(map);
    activeHost?.pushStudentOverride?.(item);
  } else {
    delete map[cleanCode];
    setStudentOverrides(map);
    activeHost?.deleteStudentOverride?.(cleanCode);
    // Clean up custom face entry for deleted custom student
    const faces = getCustomFaces();
    if (faces[cleanCode]) {
      delete faces[cleanCode];
      setCustomFaces(faces);
    }
  }
  rebuildStudentIndex(null);
}

function restoreDeletedStudent(code) {
  const cleanCode = String(code || '').trim();
  if (!cleanCode) return;
  const map = getStudentOverrides();
  if (map[cleanCode]) {
    delete map[cleanCode];
    setStudentOverrides(map);
    activeHost?.deleteStudentOverride?.(cleanCode);
    rebuildStudentIndex(null);
  }
}

function avatarUrlOf(s) {
  if (!s) return AVATAR_FALLBACK;
  if (s.photo && (s.photo.startsWith('data:') || s.photo.startsWith('blob:') || s.photo.startsWith('http'))) return s.photo;
  const idx = s._baseIdx;
  if (idx != null) {
    const cached = baseAvatarUrlCache.get(idx);
    if (cached) return cached;
    if (avatarRawBuf && avatarSlices) {
      const off = avatarSlices[idx * 2];
      const len = avatarSlices[idx * 2 + 1];
      if (len > 0) {
        const blob = new Blob([new Uint8Array(avatarRawBuf, off, len)], { type: 'image/jpeg' });
        const u = URL.createObjectURL(blob);
        baseAvatarUrlCache.set(idx, u);
        return u;
      }
    }
  }
  return AVATAR_FALLBACK;
}

function rebuildStudentIndex(cachedCohort = null) {
  const customFaces = getCustomFaces();
  const overrides = getStudentOverrides();
  byCode = new Map();
  const nextStudents = [];
  const seenBaseCodes = new Set();

  for (let i = 0; i < baseStudents.length; i++) {
    const b = baseStudents[i];
    seenBaseCodes.add(b.code);
    const ov = overrides[b.code];
    if (ov?.deleted) continue;
    const extra = customFaces[b.code];
    const s = {
      ...b,
      name: (ov && ov.name) ? ov.name : b.name,
      room: (ov && ov.room) ? ov.room : b.room,
      no: (ov && ov.no !== undefined) ? ov.no : b.no,
      photo: extra?.photo || ov?.photo || b.photo || '',
      d: extra?.d?.length ? [...(b.d || []), ...extra.d] : (b.d || []),
      w: extra?.w?.length ? [...(b.w || []), ...extra.w] : (b.w || []),
      u: extra?.u?.length ? [...(b.u || []), ...extra.u] : (b.u || []),
      g: extra?.g || b.g,
      _hasCustom: Boolean(extra),
      _edited: Boolean(ov && !ov.deleted),
      _isCustomStudent: false,
    };
    byCode.set(s.code, s);
    nextStudents.push(s);
  }

  // Append teacher-added custom students
  for (const ov of Object.values(overrides)) {
    if (!ov?.code || ov.deleted || seenBaseCodes.has(ov.code)) continue;
    const extra = customFaces[ov.code];
    const s = {
      _baseIdx: null,
      code: String(ov.code),
      no: ov.no === '' || ov.no == null ? null : Number(ov.no),
      room: String(ov.room || 'ม.3/2'),
      advisor: '',
      name: String(ov.name || ''),
      _nf: 0,
      photo: extra?.photo || ov.photo || '',
      d: extra?.d ? [...extra.d] : [],
      w: extra?.w ? [...extra.w] : [],
      u: extra?.u ? [...extra.u] : [],
      g: extra?.g || null,
      _hasCustom: Boolean(extra),
      _edited: false,
      _isCustomStudent: true,
    };
    byCode.set(s.code, s);
    nextStudents.push(s);
  }

  students = nextStudents;

  const N = students.length;
  let totalD = 0, totalW = 0, totalU = 0;
  for (let i = 0; i < N; i++) {
    totalD += (students[i].d || []).length;
    totalW += (students[i].w || []).length;
    totalU += (students[i].u || []).length;
  }

  refRawData = new Float32Array(totalD * DIM);
  refCenteredData = new Float32Array(totalD * DIM);
  refStudentIdx = new Int32Array(totalD);
  wideRawData = new Float32Array(totalW * DIM);
  wideCenteredData = new Float32Array(totalW * DIM);
  wideRefStudentIdx = new Int32Array(totalW);
  upperRawData = new Float32Array(totalU * DIM);
  upperCenteredData = new Float32Array(totalU * DIM);
  upperRefStudentIdx = new Int32Array(totalU);

  const fullCentroids = new Float32Array(N * DIM);
  const wideCentroids = new Float32Array(N * DIM);
  const upperCentroids = new Float32Array(N * DIM);
  fullHasVec = new Uint8Array(N);
  wideHasVec = new Uint8Array(N);
  upperHasVec = new Uint8Array(N);

  // Pre-allocated scratch buffers (zero GC churn inside student loop)
  const fSum = new Float32Array(DIM);
  const wSum = new Float32Array(DIM);
  const uSum = new Float32Array(DIM);

  let k = 0, wk = 0, uk = 0;
  for (let i = 0; i < N; i++) {
    fSum.fill(0);
    let fCnt = 0;
    for (const rawV of (students[i].d || [])) {
      const vec = decodeVec512(rawV);
      if (vec) {
        refRawData.set(vec, k * DIM);
        const cv = centerVec512(vec, arcMuFull);
        refCenteredData.set(cv, k * DIM);
        for (let j = 0; j < DIM; j++) fSum[j] += cv[j];
        refStudentIdx[k++] = i;
        fCnt++;
      }
    }
    if (fCnt) {
      let n = 0;
      for (let j = 0; j < DIM; j++) n += fSum[j] * fSum[j];
      n = Math.sqrt(n) || 1;
      for (let j = 0; j < DIM; j++) fullCentroids[i * DIM + j] = fSum[j] / n;
      fullHasVec[i] = 1;
    }

    wSum.fill(0);
    let wCnt = 0;
    for (const rawV of (students[i].w || [])) {
      const vec = decodeVec512(rawV);
      if (vec) {
        wideRawData.set(vec, wk * DIM);
        const cv = centerVec512(vec, arcMuWide);
        wideCenteredData.set(cv, wk * DIM);
        for (let j = 0; j < DIM; j++) wSum[j] += cv[j];
        wideRefStudentIdx[wk++] = i;
        wCnt++;
      }
    }
    if (wCnt) {
      let n = 0;
      for (let j = 0; j < DIM; j++) n += wSum[j] * wSum[j];
      n = Math.sqrt(n) || 1;
      for (let j = 0; j < DIM; j++) wideCentroids[i * DIM + j] = wSum[j] / n;
      wideHasVec[i] = 1;
    }

    uSum.fill(0);
    let uCnt = 0;
    for (const rawV of (students[i].u || [])) {
      const vec = decodeVec512(rawV);
      if (vec) {
        upperRawData.set(vec, uk * DIM);
        const cv = centerVec512(vec, arcMuUpper);
        upperCenteredData.set(cv, uk * DIM);
        for (let j = 0; j < DIM; j++) uSum[j] += cv[j];
        upperRefStudentIdx[uk++] = i;
        uCnt++;
      }
    }
    if (uCnt) {
      let n = 0;
      for (let j = 0; j < DIM; j++) n += uSum[j] * uSum[j];
      n = Math.sqrt(n) || 1;
      for (let j = 0; j < DIM; j++) upperCentroids[i * DIM + j] = uSum[j] / n;
      upperHasVec[i] = 1;
    }
  }
  refStudentIdx = refStudentIdx.subarray(0, k);
  wideRefStudentIdx = wideRefStudentIdx.subarray(0, wk);
  upperRefStudentIdx = upperRefStudentIdx.subarray(0, uk);

  if (!dbReady || k === 0) return;

  const ovCount = Object.keys(overrides).length;
  const cohortKey = `${currentDbSig}|${N}|${k}|${wk}|${uk}|${Object.keys(customFaces).length}|${ovCount}`;
  if (
    cachedCohort
    && cachedCohort.key === cohortKey
    && cachedCohort.fullStuMean?.length === N
    && cachedCohort.wideStuMean?.length === N
    && cachedCohort.upperStuMean?.length === N
  ) {
    fullStuMean = cachedCohort.fullStuMean; fullStuStd = cachedCohort.fullStuStd;
    wideStuMean = cachedCohort.wideStuMean; wideStuStd = cachedCohort.wideStuStd;
    upperStuMean = cachedCohort.upperStuMean; upperStuStd = cachedCohort.upperStuStd;
    return;
  }

  const ft = computeCohortTNorm(fullCentroids, fullHasVec, N);
  fullStuMean = ft.mean; fullStuStd = ft.std;
  const wt = computeCohortTNorm(wideCentroids, wideHasVec, N);
  wideStuMean = wt.mean; wideStuStd = wt.std;
  const ut = computeCohortTNorm(upperCentroids, upperHasVec, N);
  upperStuMean = ut.mean; upperStuStd = ut.std;

  if (currentDbSig && N > 0) {
    fastIdbSet(COHORT_IDB_KEY, {
      key: cohortKey,
      fullStuMean, fullStuStd,
      wideStuMean, wideStuStd,
      upperStuMean, upperStuStd,
    });
  }
}

/* ───────────────────────── Encrypted Binary Loader ───────────────────────── */
async function getDerivedAesKey(passphrase, saltB64, iter) {
  const kId = `${saltB64}:${iter}`;
  if (pbkdfKeyCache.has(kId)) return pbkdfKeyCache.get(kId);
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: b64ToBytes(saltB64), iterations: iter, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  );
  pbkdfKeyCache.set(kId, key);
  return key;
}

async function decryptEnvelopeToBuffer(buf, passphrase) {
  const view = new DataView(buf);
  const headerLen = view.getUint32(0, false);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, headerLen)));
  const ct = new Uint8Array(buf, 4 + headerLen);
  const key = await getDerivedAesKey(passphrase, header.salt, header.iter || 120000);
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(header.iv) }, key, ct);
  return { header, plainBuf };
}

async function fetchBufferWithProgress(url, onPct) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`fetch_failed:${res.status}`);
  const total = Number(res.headers.get('content-length')) || 0;
  if (!res.body?.getReader) return res.arrayBuffer();
  const reader = res.body.getReader();
  const chunks = [];
  let loaded = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value?.byteLength) {
      chunks.push(value);
      loaded += value.byteLength;
      if (total > 0 && onPct) onPct(Math.min(99, Math.round((loaded / total) * 100)));
    }
  }
  const merged = new Uint8Array(loaded);
  let off = 0;
  for (const c of chunks) { merged.set(c, off); off += c.byteLength; }
  return merged.buffer;
}

function applyRosterData(roster) {
  const rooms = roster.rooms || [];
  const advisors = roster.advisors || [];
  const rows = roster.rows || [];
  currentDbSig = roster.buildId || '';
  baseStudents = rows.map((r, idx) => ({
    _baseIdx: idx,
    code: String(r[0]),
    no: r[1] === '' || r[1] == null ? null : Number(r[1]),
    room: rooms[r[2]] || '',
    advisor: advisors[r[3]] || '',
    name: String(r[4] || ''),
    _nf: Number(r[5]) || 0,
    photo: '',
    d: [],
    w: [],
    u: [],
    g: null,
  }));
  rosterReady = true;
  rebuildStudentIndex();
}

function applyAvatarsBuffer(plainBuf) {
  const view = new DataView(plainBuf);
  const count = view.getUint32(0, true);
  if (count !== baseStudents.length) return false;
  for (const u of baseAvatarUrlCache.values()) { try { URL.revokeObjectURL(u); } catch {} }
  baseAvatarUrlCache.clear();
  avatarRawBuf = plainBuf;
  avatarSlices = new Int32Array(count * 2);
  let off = 4;
  for (let i = 0; i < count; i++) {
    const len = view.getUint16(off, true);
    off += 2;
    avatarSlices[i * 2] = off;
    avatarSlices[i * 2 + 1] = len;
    off += len;
  }
  avatarsReady = true;
  return true;
}

function applyVectorsBuffer(plainBuf, cachedCohort = null) {
  const view = new DataView(plainBuf);
  const bytes = new Uint8Array(plainBuf);
  let off = 0;
  const count = view.getUint32(off, true); off += 4;
  if (count !== baseStudents.length) return false;

  const readF32 = (n) => {
    const out = new Float32Array(n);
    for (let k = 0; k < n; k++) { out[k] = view.getFloat32(off, true); off += 4; }
    return out;
  };
  arcMuFull = readF32(DIM);
  arcMuWide = readF32(DIM);
  arcMuUpper = readF32(DIM);
  geoStats = { mu: [...readF32(18)], std: [...readF32(18)] };

  const readQVecs = (n) => {
    const list = new Array(n);
    for (let k = 0; k < n; k++) {
      const scale = view.getFloat32(off, true); off += 4;
      const q = new Int8Array(plainBuf, off, DIM); off += DIM;
      const f = new Float32Array(DIM);
      let norm = 0;
      for (let j = 0; j < DIM; j++) { const v = q[j] * scale; f[j] = v; norm += v * v; }
      norm = Math.sqrt(norm) || 1;
      for (let j = 0; j < DIM; j++) f[j] /= norm;
      f._normed = true;
      list[k] = f;
    }
    return list;
  };

  for (let i = 0; i < count; i++) {
    const nd = bytes[off++];
    const nw = bytes[off++];
    const nu = bytes[off++];
    const hasGeo = bytes[off++];
    baseStudents[i].d = nd ? readQVecs(nd) : [];
    baseStudents[i].w = nw ? readQVecs(nw) : [];
    baseStudents[i].u = nu ? readQVecs(nu) : [];
    baseStudents[i].g = hasGeo ? [...readF32(18)] : null;
  }

  dbReady = true;
  rebuildStudentIndex(cachedCohort);
  return true;
}

/* ───────────────────────── AI Runtime & Model Loader ───────────────────────── */
let modelsReady = false;
let detectorReady = false;
let tinyNetReady = false;
let ssdNetReady = false;
let tfBackendMode = 'webgl';
let arcSess = null;
let lm106Sess = null;
let bgEnhanceStarted = false;
let modelsPromise = null;
let tfCpuSwitching = null;

async function switchTfToCpu(reason = '') {
  if (tfBackendMode === 'cpu' || !faceapi) return true;
  if (tfCpuSwitching) return tfCpuSwitching;
  tfCpuSwitching = (async () => {
    try {
      const tf = faceapi.tf;
      if (tf && typeof tf.setBackend === 'function') {
        await tf.setBackend('cpu');
        await tf.ready();
        tfBackendMode = 'cpu';
        console.warn('Attendance TF.js switched to CPU:', reason);
        return true;
      }
    } catch { /* ignore */ } finally {
      tfCpuSwitching = null;
    }
    return false;
  })();
  return tfCpuSwitching;
}

async function ensureHealthyTfBackend() {
  try {
    const tf = faceapi?.tf;
    if (!tf) return;
    await tf.ready();
    tfBackendMode = tf.getBackend ? tf.getBackend() : 'webgl';
    const val = tf.tidy(() => {
      const a = tf.tensor2d([[1, 2]], [1, 2]);
      const b = tf.tensor2d([[3], [4]], [2, 1]);
      return a.matMul(b).relu().dataSync()[0];
    });
    if (!Number.isFinite(val) || Math.abs(val - 11) > 0.5) {
      await switchTfToCpu(`webgl_sanity_${val}`);
    }
  } catch (e) {
    await switchTfToCpu(e?.message || 'webgl_init_err');
  }
}

function loadBackgroundEnhancements() {
  if (bgEnhanceStarted) return;
  bgEnhanceStarted = true;
  setTimeout(async () => {
    try {
      const ortMod = await ensureOrt();
      const lm106Url = new URL('./models/2d106det.onnx', window.location.href).href;
      lm106Sess = await ortMod.InferenceSession.create(lm106Url, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'basic',
      });
    } catch { lm106Sess = null; }
    if (!isTouchMobile() && tfBackendMode !== 'cpu' && (navigator.deviceMemory || 8) >= 4) {
      try {
        await faceapi.nets.ssdMobilenetv1.loadFromUri('models');
        ssdNetReady = true;
      } catch { ssdNetReady = false; }
    }
  }, 2200);
}

function preloadModels(onStage) {
  if (modelsReady && arcSess) return Promise.resolve();
  if (!modelsPromise) {
    modelsPromise = (async () => {
      try {
        const stage0 = (async () => {
          await ensureFaceApi();
          await ensureHealthyTfBackend();
          await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri('models').then(() => { tinyNetReady = true; }),
            faceapi.nets.faceLandmark68Net.loadFromUri('models'),
          ]);
          detectorReady = true;
          onStage?.('detector');
        })();

        const arcUrl = new URL('./models/w600k_mbf.onnx', window.location.href).href;
        const stage1 = (async () => {
          const ortMod = await ensureOrt();
          const opts = { executionProviders: ['wasm'], graphOptimizationLevel: 'basic' };
          try {
            arcSess = await ortMod.InferenceSession.create(arcUrl, opts);
          } catch {
            ortMod.env.wasm.proxy = false;
            try {
              arcSess = await ortMod.InferenceSession.create(arcUrl, opts);
            } catch {
              ortMod.env.wasm.simd = false;
              arcSess = await ortMod.InferenceSession.create(arcUrl, opts);
            }
          }
        })();

        await Promise.all([stage0, stage1]);
        modelsReady = true;
        onStage?.('ready');
        loadBackgroundEnhancements();
      } catch (err) {
        modelsPromise = null;
        throw err;
      }
    })();
  }
  return modelsPromise;
}

/* ───────────────────────── Face Alignment & Matching ───────────────────────── */
const ptDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function ptAvg(pts) {
  let x = 0, y = 0;
  for (const p of pts) { x += p.x; y += p.y; }
  return { x: x / pts.length, y: y / pts.length };
}

const probeCanvas = document.createElement('canvas');
probeCanvas.width = 24; probeCanvas.height = 24;
const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });

const lm106Canvas = document.createElement('canvas');
lm106Canvas.width = 192; lm106Canvas.height = 192;
const lm106Ctx = lm106Canvas.getContext('2d', { willReadFrequently: true });

const arcAlignCanvas = document.createElement('canvas');
arcAlignCanvas.width = 112; arcAlignCanvas.height = 112;
const arcAlignCtx = arcAlignCanvas.getContext('2d', { willReadFrequently: true });

const workCanvas = document.createElement('canvas');
const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });

function autoEnhanceOffscreen(ctx, w, h) {
  probeCtx.drawImage(ctx.canvas, 0, 0, w, h, 0, 0, 24, 24);
  const pd = probeCtx.getImageData(4, 3, 16, 18).data;
  let sumL = 0, sumR = 0, sumG = 0, sumB = 0, cnt = 0;
  for (let i = 0; i < pd.length; i += 4) {
    const r = pd[i], g = pd[i + 1], b = pd[i + 2];
    sumR += r; sumG += g; sumB += b;
    sumL += r * 0.299 + g * 0.587 + b * 0.114;
    cnt++;
  }
  if (!cnt) return;
  const avgL = sumL / cnt;
  const avgR = sumR / cnt, avgG = sumG / cnt, avgB = sumB / cnt;
  const avgRGB = (avgR + avgG + avgB) / 3 || 1;
  const wbR = 1 + (Math.min(1.25, Math.max(0.8, avgRGB / (avgR || 1))) - 1) * 0.35;
  const wbG = 1 + (Math.min(1.25, Math.max(0.8, avgRGB / (avgG || 1))) - 1) * 0.35;
  const wbB = 1 + (Math.min(1.25, Math.max(0.8, avgRGB / (avgB || 1))) - 1) * 0.35;
  const gain = avgL < 105 ? Math.min(1.75, 126 / Math.max(26, avgL)) : 1;
  if (gain === 1 && Math.abs(wbR - 1) < 0.05 && Math.abs(wbB - 1) < 0.05) return;

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const gR = gain * wbR, gG = gain * wbG, gB = gain * wbB;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] * gR, g = d[i + 1] * gG, b = d[i + 2] * gB;
    d[i] = r > 255 ? 255 : r;
    d[i + 1] = g > 255 ? 255 : g;
    d[i + 2] = b > 255 ? 255 : b;
  }
  ctx.putImageData(img, 0, 0);
}

function avgCanvasBrightness(ctx, w, h) {
  try {
    const d = ctx.getImageData(Math.floor(w * 0.2), Math.floor(h * 0.2), Math.max(8, Math.floor(w * 0.6)), Math.max(8, Math.floor(h * 0.6))).data;
    let sum = 0, cnt = 0;
    for (let i = 0; i < d.length; i += 64) {
      sum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
      cnt++;
    }
    return cnt ? sum / cnt : 0;
  } catch { return 100; }
}

function faceSharpness(ctx, box, maxW, maxH) {
  const x = Math.max(2, Math.floor(box.x));
  const y = Math.max(2, Math.floor(box.y));
  const w = Math.min(maxW - x - 2, Math.floor(box.width));
  const h = Math.min(maxH - y - 2, Math.floor(box.height));
  if (w < 24 || h < 24) return 999;
  const d = ctx.getImageData(x, y, w, h).data;
  const luma = (px, py) => {
    const idx = (py * w + px) * 4;
    return d[idx] * 0.3 + d[idx + 1] * 0.59 + d[idx + 2] * 0.11;
  };
  let sum = 0, sumSq = 0, n = 0;
  for (let py = 2; py < h - 2; py += 4) {
    for (let px = 2; px < w - 2; px += 4) {
      const lap = 4 * luma(px, py) - luma(px - 2, py) - luma(px + 2, py) - luma(px, py - 2) - luma(px, py + 2);
      sum += lap; sumSq += lap * lap; n++;
    }
  }
  if (!n) return 999;
  const mean = sum / n;
  return sumSq / n - mean * mean;
}

function fitSim2D(src, dst) {
  let sx = 0, sy = 0, dx = 0, dy = 0;
  const n = src.length;
  for (let i = 0; i < n; i++) { sx += src[i][0]; sy += src[i][1]; dx += dst[i][0]; dy += dst[i][1]; }
  sx /= n; sy /= n; dx /= n; dy /= n;
  let numA = 0, numB = 0, den = 0;
  for (let i = 0; i < n; i++) {
    const ux = src[i][0] - sx, uy = src[i][1] - sy;
    const vx = dst[i][0] - dx, vy = dst[i][1] - dy;
    numA += ux * vx + uy * vy;
    numB += ux * vy - uy * vx;
    den += ux * ux + uy * uy;
  }
  const a = numA / (den || 1), b = numB / (den || 1);
  return { a, b, tx: dx - (a * sx - b * sy), ty: dy - (b * sx + a * sy) };
}

async function detect106FromCanvas(srcCanvas, box) {
  if (!lm106Sess || !box || !ort) return null;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const side = Math.max(box.width, box.height) * 1.5;
  const scale = 192 / (side || 1);
  lm106Ctx.setTransform(1, 0, 0, 1, 0, 0);
  lm106Ctx.fillStyle = '#000';
  lm106Ctx.fillRect(0, 0, 192, 192);
  lm106Ctx.setTransform(scale, 0, 0, scale, 96 - cx * scale, 96 - cy * scale);
  lm106Ctx.drawImage(srcCanvas, 0, 0);
  const d = lm106Ctx.getImageData(0, 0, 192, 192).data;
  const stride = 192 * 192;
  const buf = new Float32Array(3 * stride);
  for (let i = 0; i < stride; i++) {
    buf[i] = d[i * 4];
    buf[stride + i] = d[i * 4 + 1];
    buf[2 * stride + i] = d[i * 4 + 2];
  }
  const res = await lm106Sess.run({ [lm106Sess.inputNames[0]]: new ort.Tensor('float32', buf, [1, 3, 192, 192]) });
  const raw = res[lm106Sess.outputNames[0]].data;
  const pts = new Array(106);
  const half = side / 2;
  for (let i = 0; i < 106; i++) {
    pts[i] = { x: cx + raw[i * 2] * half, y: cy + raw[i * 2 + 1] * half };
  }
  return pts;
}

const get5Pts106 = (p) => [[p[38].x, p[38].y], [p[88].x, p[88].y], [p[86].x, p[86].y], [p[52].x, p[52].y], [p[61].x, p[61].y]];
const get3Pts106 = (p) => [[p[38].x, p[38].y], [p[88].x, p[88].y], [p[86].x, p[86].y]];
function get5PtsFrom68(lm) {
  const p = lm.positions;
  const le = ptAvg(p.slice(36, 42));
  const re = ptAvg(p.slice(42, 48));
  return [[le.x, le.y], [re.x, re.y], [p[30].x, p[30].y], [p[48].x, p[48].y], [p[54].x, p[54].y]];
}
function get3PtsFrom68(lm) {
  const p = lm.positions;
  const le = ptAvg(p.slice(36, 42));
  const re = ptAvg(p.slice(42, 48));
  return [[le.x, le.y], [re.x, re.y], [p[30].x, p[30].y]];
}

function extractAnatomy106(p) {
  if (!p || p.length < 106) return null;
  const le = p[38], re = p[88];
  const iod = ptDist(le, re);
  if (iod < 8) return null;
  const eyeMid = { x: (le.x + re.x) / 2, y: (le.y + re.y) / 2 };
  const lEyeW = ptDist(p[35], p[39]);
  const rEyeW = ptDist(p[89], p[93]);
  const lEyeH = ptDist(p[40], p[33]);
  const rEyeH = ptDist(p[94], p[87]);
  return [
    ((lEyeW + rEyeW) / 2) / iod, ptDist(p[39], p[89]) / iod, ptDist(p[35], p[93]) / iod, ((lEyeH + rEyeH) / 2) / iod,
    ptDist(p[43], p[101]) / iod, ptDist(p[46], p[97]) / iod, ((ptDist(p[49], le) + ptDist(p[104], re)) / 2) / iod,
    ((ptDist(p[49], p[45]) + ptDist(p[104], p[99])) / 2) / iod,
    ptDist(p[72], p[86]) / iod, ptDist(eyeMid, p[86]) / iod, ptDist(p[77], p[83]) / iod, ptDist(p[72], p[80]) / iod,
    ptDist(p[1], p[17]) / iod, ptDist(p[12], p[28]) / iod, ptDist(p[16], p[32]) / iod, ptDist(eyeMid, p[0]) / iod,
    ptDist(p[52], p[61]) / iod, ptDist(p[80], p[71]) / iod,
  ].map((v) => Math.round(v * 1000) / 1000);
}

function analyze106Face(p) {
  if (!p || p.length < 106) return null;
  const le = p[38], re = p[88];
  const iod = ptDist(le, re);
  if (iod < 8) return null;
  const lEar = ptDist(p[40], p[33]) / (ptDist(p[35], p[39]) || 1);
  const rEar = ptDist(p[94], p[87]) / (ptDist(p[89], p[93]) || 1);
  const ear = (lEar + rEar) / 2;
  const mouthW = ptDist(p[52], p[61]) || 1;
  const mar = ptDist(p[62], p[71]) / mouthW;
  const mouthRatio = mouthW / iod;
  const rollDeg = Math.atan2(re.y - le.y, re.x - le.x) * (180 / Math.PI);
  const yawRatio = ptDist(p[86], p[1]) / (ptDist(p[86], p[17]) || 1);
  const frontalScore = Math.max(0.4, 1 - Math.abs(Math.log(Math.max(0.35, Math.min(2.8, yawRatio)))) * 0.7);
  const smiling = mouthRatio >= 0.89 && mar >= 0.12;
  const mouthMoving = mar >= 0.20 || mouthRatio >= 0.94;
  const squinting = ear >= 0.055 && ear < 0.18;
  const fullyBlinking = !smiling && ear < 0.055;
  const tilted = Math.abs(rollDeg) >= 11 && Math.abs(rollDeg) <= 48;
  return { ear, mar, rollDeg, yawRatio, frontalScore, tilted, smiling, mouthMoving, squinting, fullyBlinking, geo: extractAnatomy106(p) };
}

function analyze68Face(lm) {
  const p = lm?.positions;
  if (!p || p.length < 68) return null;
  const le = ptAvg(p.slice(36, 42));
  const re = ptAvg(p.slice(42, 48));
  const iod = ptDist(le, re);
  if (iod < 8) return null;
  const eyeMid = { x: (le.x + re.x) / 2, y: (le.y + re.y) / 2 };
  const lEyeW = ptDist(p[36], p[39]);
  const rEyeW = ptDist(p[42], p[45]);
  const lEyeH = (ptDist(p[37], p[41]) + ptDist(p[38], p[40])) / 2;
  const rEyeH = (ptDist(p[43], p[47]) + ptDist(p[44], p[46])) / 2;
  const ear = ((lEyeW > 0 ? lEyeH / lEyeW : 0) + (rEyeW > 0 ? rEyeH / rEyeW : 0)) / 2;
  const mouthW = ptDist(p[48], p[54]) || 1;
  const mar = ((ptDist(p[61], p[67]) + ptDist(p[62], p[66]) + ptDist(p[63], p[65])) / 3) / mouthW;
  const rollDeg = Math.atan2(re.y - le.y, re.x - le.x) * (180 / Math.PI);
  const yawRatio = ptDist(p[30], le) / (ptDist(p[30], re) || 1);
  const frontalScore = Math.max(0.4, 1 - Math.abs(Math.log(Math.max(0.35, Math.min(2.8, yawRatio)))) * 0.65);
  const smiling = mouthW / iod >= 0.89 && mar >= 0.12;
  const mouthMoving = mar >= 0.20 || mouthW / iod >= 0.94;
  const squinting = ear >= 0.055 && ear < 0.18;
  const fullyBlinking = !smiling && ear < 0.055;
  const tilted = Math.abs(rollDeg) >= 11 && Math.abs(rollDeg) <= 48;
  const geo = [
    ((lEyeW + rEyeW) / 2) / iod, ptDist(p[39], p[42]) / iod, ptDist(p[36], p[45]) / iod,
    ptDist(eyeMid, p[29]) / iod, ptDist(p[17], p[26]) / iod, ptDist(p[0], p[16]) / iod,
  ].map((v) => Math.round(v * 1000) / 1000);
  return { ear, mar, rollDeg, yawRatio, frontalScore, tilted, smiling, mouthMoving, squinting, fullyBlinking, geo };
}

function detectLowerOcclusion(ctx, pts106, lm68, box, maxW, maxH) {
  try {
    const sample = (cx, cy, rw, rh) => {
      const x = Math.max(0, Math.min(maxW - 4, Math.floor(cx - rw / 2)));
      const y = Math.max(0, Math.min(maxH - 4, Math.floor(cy - rh / 2)));
      const w = Math.max(4, Math.min(maxW - x, Math.floor(rw)));
      const h = Math.max(4, Math.min(maxH - y, Math.floor(rh)));
      const d = ctx.getImageData(x, y, w, h).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 8) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      return n ? [r / n, g / n, b / n] : [128, 128, 128];
    };
    let browMid, eyeMid, mouthMid;
    if (pts106) {
      browMid = ptAvg([pts106[49], pts106[46], pts106[97], pts106[104]]);
      eyeMid = ptAvg([pts106[38], pts106[88]]);
      mouthMid = ptAvg([pts106[52], pts106[61], pts106[62], pts106[71]]);
    } else {
      const p = lm68.positions;
      browMid = ptAvg(p.slice(19, 25));
      eyeMid = ptAvg(p.slice(36, 48));
      mouthMid = ptAvg([p[48], p[54], p[51], p[57]]);
    }
    const foreheadY = browMid.y - (eyeMid.y - browMid.y) * 0.65;
    const upper = sample(browMid.x, foreheadY, box.width * 0.34, box.height * 0.14);
    const lower = sample(mouthMid.x, mouthMid.y, box.width * 0.42, box.height * 0.22);
    const uW = upper[0] - upper[2], lW = lower[0] - lower[2];
    const delta = Math.hypot(upper[0] - lower[0], upper[1] - lower[1], upper[2] - lower[2]);
    return (uW > 14 && lW < 4 && delta > 36) || delta > 68;
  } catch { return false; }
}

async function embedArcFaceAligned(srcCanvas, pts5, dst = ARC_DST, { flip = false, maskLower = false } = {}) {
  if (!arcSess || !pts5?.length || !ort) return null;
  const { a, b, tx, ty } = fitSim2D(pts5, dst);
  arcAlignCtx.setTransform(1, 0, 0, 1, 0, 0);
  arcAlignCtx.fillStyle = '#808080';
  arcAlignCtx.fillRect(0, 0, 112, 112);
  if (flip) { arcAlignCtx.translate(112, 0); arcAlignCtx.scale(-1, 1); }
  arcAlignCtx.transform(a, b, -b, a, tx, ty);
  arcAlignCtx.drawImage(srcCanvas, 0, 0);
  if (maskLower) {
    arcAlignCtx.setTransform(1, 0, 0, 1, 0, 0);
    arcAlignCtx.fillStyle = '#dce7ee';
    arcAlignCtx.fillRect(0, 68, 112, 44);
  }
  const data = arcAlignCtx.getImageData(0, 0, 112, 112).data;
  const stride = 112 * 112;
  const buf = new Float32Array(3 * stride);
  for (let i = 0; i < stride; i++) {
    buf[i] = (data[i * 4] - 127.5) / 127.5;
    buf[stride + i] = (data[i * 4 + 1] - 127.5) / 127.5;
    buf[2 * stride + i] = (data[i * 4 + 2] - 127.5) / 127.5;
  }
  const res = await arcSess.run({ [arcSess.inputNames[0]]: new ort.Tensor('float32', buf, [1, 3, 112, 112]) });
  const out = Float32Array.from(res[arcSess.outputNames[0]].data);
  let norm = 0;
  for (let i = 0; i < out.length; i++) norm += out[i] * out[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < out.length; i++) out[i] /= norm;
  return out;
}

function blendUnitVec(prev, cur, curWeight) {
  if (!prev || !cur) return cur;
  const out = new Float32Array(DIM);
  let n = 0;
  const pw = 1 - curWeight;
  for (let i = 0; i < DIM; i++) {
    const v = cur[i] * curWeight + prev[i] * pw;
    out[i] = v; n += v * v;
  }
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < DIM; i++) out[i] /= n;
  return out;
}

function geoTraitSimilarity(a, b, { includeMouth = true, includeEyeHeight = true } = {}) {
  if (!a || !b || a.length !== b.length || a.length < 6) return 0;
  const limit = (a.length === 18 && !includeMouth) ? 16 : a.length;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < limit; i++) {
    if (a.length === 18 && i === 3 && !includeEyeHeight) continue;
    const mu = geoStats?.mu?.[i] ?? 0;
    const sd = geoStats?.std?.[i] || 0.05;
    const za = (a[i] - mu) / sd;
    const zb = (b[i] - mu) / sd;
    dot += za * zb; na += za * za; nb += zb * zb;
  }
  const den = Math.sqrt(na * nb);
  return den > 1e-4 ? dot / den : 0;
}

function ensureScoreBufs(N) {
  if (maxRawCosBuf.length !== N) {
    maxRawCosBuf = new Float32Array(N);
    maxCenCosBuf = new Float32Array(N);
    wideRawCosBuf = new Float32Array(N);
    wideCenCosBuf = new Float32Array(N);
    upperRawCosBuf = new Float32Array(N);
    upperCenCosBuf = new Float32Array(N);
  }
}

function scoreChannelVecs(desc512, rawData, cenData, idxArr, mu, rawBuf, cenBuf) {
  rawBuf.fill(-9);
  cenBuf.fill(-9);
  const qCen = centerVec512(desc512, mu);
  const total = idxArr.length;
  for (let k = 0; k < total; k++) {
    const base = k * DIM;
    let rCos = 0, cCos = 0;
    for (let j = 0; j < DIM; j += 4) {
      rCos += desc512[j] * rawData[base + j] + desc512[j + 1] * rawData[base + j + 1]
        + desc512[j + 2] * rawData[base + j + 2] + desc512[j + 3] * rawData[base + j + 3];
      cCos += qCen[j] * cenData[base + j] + qCen[j + 1] * cenData[base + j + 1]
        + qCen[j + 2] * cenData[base + j + 2] + qCen[j + 3] * cenData[base + j + 3];
    }
    const si = idxArr[k];
    if (rCos > rawBuf[si]) rawBuf[si] = rCos;
    if (cCos > cenBuf[si]) cenBuf[si] = cCos;
  }
}

function bestMatch(desc512, liveGeo, channel = 'full', geoOpts = {}) {
  const isUpper = channel === 'upper';
  const isWide = channel === 'wide';
  const rawData = isUpper ? upperRawData : isWide ? wideRawData : refRawData;
  const cenData = isUpper ? upperCenteredData : isWide ? wideCenteredData : refCenteredData;
  const idxArr = isUpper ? upperRefStudentIdx : isWide ? wideRefStudentIdx : refStudentIdx;
  const stuMean = isUpper ? upperStuMean : isWide ? wideStuMean : fullStuMean;
  const stuStd = isUpper ? upperStuStd : isWide ? wideStuStd : fullStuStd;
  const hasVec = isUpper ? upperHasVec : isWide ? wideHasVec : fullHasVec;
  const mu = isUpper ? arcMuUpper : isWide ? arcMuWide : arcMuFull;

  const N = students.length;
  if (!idxArr.length) return { s: null, cos: -1, cenCos: -1, z: -9, margin: 0, channel };
  ensureScoreBufs(N);
  scoreChannelVecs(desc512, rawData, cenData, idxArr, mu, maxRawCosBuf, maxCenCosBuf);

  const gOpts = { includeMouth: (geoOpts.includeMouth ?? true) && !isUpper, includeEyeHeight: geoOpts.includeEyeHeight ?? true };
  let qSum = 0, qSum2 = 0, qCnt = 0;
  for (let i = 0; i < N; i++) {
    if (!hasVec[i] || maxCenCosBuf[i] < -5) continue;
    const geoBonus = liveGeo && students[i].g ? geoTraitSimilarity(liveGeo, students[i].g, gOpts) * 0.024 : 0;
    const score = maxCenCosBuf[i] + geoBonus;
    maxCenCosBuf[i] = score;
    qSum += score; qSum2 += score * score; qCnt++;
  }
  if (qCnt < 2) return { s: null, cos: -1, cenCos: -1, z: -9, margin: 0, channel };
  const qMean = qSum / qCnt;
  const qStd = Math.sqrt(Math.max(0.0016, qSum2 / qCnt - qMean * qMean));

  let b1 = { i: -1, z: -99, cos: -1, cenCos: -1 };
  let b2 = { i: -1, z: -99, cos: -1, cenCos: -1 };
  for (let i = 0; i < N; i++) {
    if (!hasVec[i] || maxCenCosBuf[i] < -5) continue;
    const sVal = maxCenCosBuf[i];
    const z = 0.5 * ((sVal - qMean) / qStd + (sVal - stuMean[i]) / (stuStd[i] || 0.08));
    if (z > b1.z) { b2 = b1; b1 = { i, z, cos: maxRawCosBuf[i], cenCos: sVal }; }
    else if (z > b2.z) { b2 = { i, z, cos: maxRawCosBuf[i], cenCos: sVal }; }
  }
  return { s: b1.i >= 0 ? students[b1.i] : null, cos: b1.cos, cenCos: b1.cenCos, z: b1.z, margin: b1.z - b2.z, channel };
}

function bestUnifiedMatch(fullVec, wideVec, upperVec, liveGeo, { mouthActive = false, lowerOccluded = false, squinting = false } = {}) {
  const N = students.length;
  if (!refStudentIdx.length) return { s: null, cos: -1, cenCos: -1, z: -9, margin: 0, channel: 'unified' };
  ensureScoreBufs(N);
  const hasW = Boolean(wideVec && wideRefStudentIdx.length);
  const hasU = Boolean(upperVec && upperRefStudentIdx.length);
  scoreChannelVecs(fullVec, refRawData, refCenteredData, refStudentIdx, arcMuFull, maxRawCosBuf, maxCenCosBuf);
  if (hasW) scoreChannelVecs(wideVec, wideRawData, wideCenteredData, wideRefStudentIdx, arcMuWide, wideRawCosBuf, wideCenCosBuf);
  if (hasU) scoreChannelVecs(upperVec, upperRawData, upperCenteredData, upperRefStudentIdx, arcMuUpper, upperRawCosBuf, upperCenCosBuf);

  const gOpts = { includeMouth: !mouthActive && !lowerOccluded, includeEyeHeight: !squinting };
  let qSumF = 0, qSum2F = 0, qCntF = 0;
  let qSumW = 0, qSum2W = 0, qCntW = 0;
  let qSumU = 0, qSum2U = 0, qCntU = 0;
  for (let i = 0; i < N; i++) {
    const geoBonus = liveGeo && students[i].g ? geoTraitSimilarity(liveGeo, students[i].g, gOpts) * 0.024 : 0;
    if (fullHasVec[i] && maxCenCosBuf[i] > -5) {
      const sf = maxCenCosBuf[i] + geoBonus;
      maxCenCosBuf[i] = sf; qSumF += sf; qSum2F += sf * sf; qCntF++;
    }
    if (hasW && wideHasVec[i] && wideCenCosBuf[i] > -5) {
      const sw = wideCenCosBuf[i];
      qSumW += sw; qSum2W += sw * sw; qCntW++;
    }
    if (hasU && upperHasVec[i] && upperCenCosBuf[i] > -5) {
      const su = upperCenCosBuf[i] + geoBonus * 0.85;
      upperCenCosBuf[i] = su; qSumU += su; qSum2U += su * su; qCntU++;
    }
  }
  if (qCntF < 2) return { s: null, cos: -1, cenCos: -1, z: -9, margin: 0, channel: 'unified' };
  const qMeanF = qSumF / qCntF, qStdF = Math.sqrt(Math.max(0.0016, qSum2F / qCntF - qMeanF * qMeanF));
  const qMeanW = qCntW >= 2 ? qSumW / qCntW : 0;
  const qStdW = qCntW >= 2 ? Math.sqrt(Math.max(0.0016, qSum2W / qCntW - qMeanW * qMeanW)) : 0.1;
  const qMeanU = qCntU >= 2 ? qSumU / qCntU : 0;
  const qStdU = qCntU >= 2 ? Math.sqrt(Math.max(0.0016, qSum2U / qCntU - qMeanU * qMeanU)) : 0.1;

  const baseWFull = lowerOccluded ? 0.14 : mouthActive ? 0.36 : 0.46;
  const baseWWide = lowerOccluded ? 0.20 : mouthActive ? 0.22 : 0.24;
  const baseWUpper = lowerOccluded ? 0.66 : mouthActive ? 0.42 : 0.30;

  let b1 = { i: -1, z: -99, cos: -1, cenCos: -1 }, b2 = { i: -1, z: -99, cos: -1, cenCos: -1 };
  let f1 = { i: -1, z: -99, cos: -1, cenCos: -1 }, f2 = { i: -1, z: -99, cos: -1, cenCos: -1 };
  let u1 = { i: -1, z: -99, cos: -1, cenCos: -1 }, u2 = { i: -1, z: -99, cos: -1, cenCos: -1 };

  for (let i = 0; i < N; i++) {
    if (!fullHasVec[i] || maxCenCosBuf[i] < -5) continue;
    const zF = 0.5 * ((maxCenCosBuf[i] - qMeanF) / qStdF + (maxCenCosBuf[i] - fullStuMean[i]) / (fullStuStd[i] || 0.08));
    if (zF > f1.z) { f2 = f1; f1 = { i, z: zF, cos: maxRawCosBuf[i], cenCos: maxCenCosBuf[i] }; }
    else if (zF > f2.z) { f2 = { i, z: zF, cos: maxRawCosBuf[i], cenCos: maxCenCosBuf[i] }; }

    const validW = hasW && wideHasVec[i] && wideCenCosBuf[i] > -5 && qCntW >= 2;
    const validU = hasU && upperHasVec[i] && upperCenCosBuf[i] > -5 && qCntU >= 2;
    const zW = validW ? 0.5 * ((wideCenCosBuf[i] - qMeanW) / qStdW + (wideCenCosBuf[i] - wideStuMean[i]) / (wideStuStd[i] || 0.08)) : -99;
    const zU = validU ? 0.5 * ((upperCenCosBuf[i] - qMeanU) / qStdU + (upperCenCosBuf[i] - upperStuMean[i]) / (upperStuStd[i] || 0.08)) : -99;

    if (validU) {
      if (zU > u1.z) { u2 = u1; u1 = { i, z: zU, cos: upperRawCosBuf[i], cenCos: upperCenCosBuf[i] }; }
      else if (zU > u2.z) { u2 = { i, z: zU, cos: upperRawCosBuf[i], cenCos: upperCenCosBuf[i] }; }
    }

    const coreZ = validU ? Math.max(zF, zU) : zF;
    const mustacheShift = !lowerOccluded && validU && (zU > zF + 0.25);
    const wFull = mustacheShift ? 0.34 : baseWFull;
    const wUpper = mustacheShift ? 0.61 : baseWUpper;
    const wWide = !validW ? 0 : (zW < coreZ - 0.55) ? 0.05 : (zW < coreZ - 0.25) ? 0.14 : baseWWide;

    let wSum = wFull, zSum = wFull * zF, cSum = wFull * maxRawCosBuf[i];
    if (validW) { wSum += wWide; zSum += wWide * zW; cSum += wWide * wideRawCosBuf[i]; }
    if (validU) { wSum += wUpper; zSum += wUpper * zU; cSum += wUpper * upperRawCosBuf[i]; }
    const z = zSum / wSum, cos = cSum / wSum;
    if (z > b1.z) { b2 = b1; b1 = { i, z, cos, cenCos: maxCenCosBuf[i] }; }
    else if (z > b2.z) { b2 = { i, z, cos, cenCos: maxCenCosBuf[i] }; }
  }

  const agreeFU = Boolean(f1.i >= 0 && f1.i === u1.i && f1.i === b1.i);
  const fused = { s: b1.i >= 0 ? students[b1.i] : null, cos: b1.cos, cenCos: b1.cenCos, z: b1.z, margin: b1.z - b2.z, channel: 'unified', agreeFU };
  const upperOnly = { s: u1.i >= 0 ? students[u1.i] : null, cos: u1.cos, cenCos: u1.cenCos, z: u1.z, margin: u1.z - u2.z, channel: 'upper', agreeFU: Boolean(f1.i >= 0 && f1.i === u1.i) };
  const fullOnly = { s: f1.i >= 0 ? students[f1.i] : null, cos: f1.cos, cenCos: f1.cenCos, z: f1.z, margin: f1.z - f2.z, channel: 'full', agreeFU: Boolean(f1.i >= 0 && f1.i === u1.i) };

  const upperStrong = upperOnly.s && upperOnly.cos >= 0.33 && upperOnly.z >= 3.85 && upperOnly.margin >= 1.00;
  if (upperStrong && (lowerOccluded ? upperOnly.z >= fused.z - 0.10 : (upperOnly.z > fused.z + 0.12 || (fused.cos < 0.36 && upperOnly.cos >= fused.cos + 0.03)))) {
    return upperOnly;
  }
  if (fullOnly.s && fullOnly.cos >= 0.35 && fullOnly.z >= 3.90 && fullOnly.margin >= 0.95 && fullOnly.z > fused.z + 0.15) {
    return fullOnly;
  }
  return fused;
}

/* ───────────────────────── Attendance Records Store ───────────────────────── */
export function getAttendanceLogs() {
  const arr = LS.get(ATT_LS_KEY, []);
  return Array.isArray(arr) ? arr : [];
}

function saveAttendanceLogs(list) {
  LS.set(ATT_LS_KEY, list);
}

export function mergeCloudAttendanceLogs(cloudRows = []) {
  if (!Array.isArray(cloudRows) || !cloudRows.length) return;
  const local = getAttendanceLogs();
  const map = new Map(local.map((r) => [r.id, r]));
  let changed = false;
  for (const r of cloudRows) {
    if (!r?.id) continue;
    const prev = map.get(r.id);
    if (!prev || Number(r.updated_at || 0) >= Number(prev.updated_at || 0)) {
      map.set(r.id, {
        id: String(r.id),
        date: String(r.date || ''),
        time: String(r.time || ''),
        course_id: String(r.course_id || ''),
        course_title: String(r.course_title || ''),
        room: String(r.room || ''),
        student_code: String(r.student_code || ''),
        student_no: r.student_no === '' || r.student_no == null ? '' : Number(r.student_no),
        student_name: String(r.student_name || ''),
        status: String(r.status || 'present'),
        method: String(r.method || 'face'),
        confidence: Number(r.confidence || 0),
        note: String(r.note || ''),
        recorded_by: String(r.recorded_by || ''),
        updated_at: Number(r.updated_at || Date.now()),
      });
      changed = true;
    }
  }
  if (changed) saveAttendanceLogs([...map.values()]);
}

function makeRecordId(date, courseId, room, code) {
  return `${date}__${courseId}__${room}__${code}`;
}

/* ───────────────────────── Live View & Camera Runtime ───────────────────────── */
let activeHost = null;
let activeRoot = null;
let mounted = false;
let currentMountMode = 'attendance'; // 'attendance' | 'students'
let embeddedStudentsMode = false;

let prefs = Object.assign(
  {
    courseId: 'cs_civic',
    room: 'ม.3/2',
    date: todayIso(),
    defaultStatus: 'present', // 'present' | 'late'
    autoRecord: true,
    sound: true,
    mirror: true,
    facing: 'user',
    rosterFilter: 'all', // 'all' | 'checked' | 'unchecked' | 'issue'
    rosterSearch: '',
    teacherView: 'roster', // 'roster' | 'kiosk' | 'students'
    stuCourse: 'ALL', // 'ALL' | 'cs_civic' | 'cs_social' | 'cs_history'
    stuRoom: 'ALL',
    stuFilter: 'all', // 'all' | 'withFace' | 'noFace' | 'custom'
    stuSearch: '',
  },
  LS.get(ATT_PREFS_LS_KEY, {}),
);
// Always default date to today on fresh session if older than today
if (!prefs.date) prefs.date = todayIso();
function savePrefs() { LS.set(ATT_PREFS_LS_KEY, prefs); }

const isAdminUser = () => activeHost?.getCurrentUser?.()?.role === 'admin';
const isStudentKioskView = () => currentMountMode === 'attendance' && (!isAdminUser() || prefs.teacherView === 'kiosk');
const isStudentsManagerView = () => currentMountMode === 'students' || (isAdminUser() && prefs.teacherView === 'students');

let stream = null;
let cameraReady = false;
let scanLoopTimer = null;
let scanBusy = false;
let consecutiveNoFace = 0;
let lockedStudent = null; // { student, conf, method, mismatchRoom, autoSaved, recordId }
let autoUnlockTimer = null;
let candidate = { code: null, n: 0 };
let prevDesc = null, prevWideDesc = null, prevUpperDesc = null, prevCenter = null;
let emptyFrames = 0, emptyBrightFrames = 0;
let lastLiveFace = null;
const cooldownMap = new Map();
let rosterSearchTimer = null;
let stuSearchTimer = null;
let stuVisibleLimit = 80;

// Neon Emerald Match-Only HUD Overlay
let hudTarget = null, hudCurrent = null, hudRafId = null;
let hudMatchActive = false, matchLockPending = false;
let hudMatchPaintTs = 0, hudMatchFrames = 0, hudMatchRevealCb = null, hudMatchSafetyTimer = null;

const el = (sel) => activeRoot?.querySelector(sel) || null;

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function buildSmoothPath(ctx, pts, close = false) {
  if (!pts.length) return;
  ctx.beginPath();
  if (pts.length < 3) {
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  } else if (close) {
    const mx0 = (pts[pts.length - 1].x + pts[0].x) / 2;
    const my0 = (pts[pts.length - 1].y + pts[0].y) / 2;
    ctx.moveTo(mx0, my0);
    for (let i = 0; i < pts.length; i++) {
      const curr = pts[i], next = pts[(i + 1) % pts.length];
      ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) / 2, (curr.y + next.y) / 2);
    }
    ctx.closePath();
  } else {
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }
}

function glowStroke(ctx, lw, glowColor, coreColor) {
  ctx.strokeStyle = glowColor; ctx.lineWidth = lw * 2.7; ctx.stroke();
  ctx.strokeStyle = coreColor; ctx.lineWidth = lw; ctx.stroke();
}

function drawEarContour(ctx, topPt, midPt, lobePt, sideSign, ux, uy, vx, vy, iod, lw, glowColor, coreColor) {
  const earW = iod * 0.25;
  const ox = ux * sideSign, oy = uy * sideSign;
  ctx.beginPath();
  ctx.moveTo(topPt.x, topPt.y);
  ctx.bezierCurveTo(
    topPt.x + ox * earW * 0.92 - vx * earW * 0.36, topPt.y + oy * earW * 0.92 - vy * earW * 0.36,
    midPt.x + ox * earW * 1.18 + vx * earW * 0.08, midPt.y + oy * earW * 1.18 + vy * earW * 0.08,
    lobePt.x + ox * earW * 0.44 + vx * earW * 0.24, lobePt.y + oy * earW * 0.44 + vy * earW * 0.24,
  );
  ctx.quadraticCurveTo(lobePt.x + ox * earW * 0.14 + vx * earW * 0.16, lobePt.y + oy * earW * 0.14 + vy * earW * 0.16, lobePt.x, lobePt.y);
  glowStroke(ctx, lw, glowColor, coreColor);
}

function clearOverlay() {
  hudTarget = null; hudCurrent = null; hudMatchActive = false; matchLockPending = false;
  hudMatchPaintTs = 0; hudMatchFrames = 0; hudMatchRevealCb = null;
  clearTimeout(hudMatchSafetyTimer); hudMatchSafetyTimer = null;
  if (hudRafId) { cancelAnimationFrame(hudRafId); hudRafId = null; }
  const c = el('#att-overlay');
  if (c && c.width && c.height) c.getContext('2d').clearRect(0, 0, c.width, c.height);
}

function renderFaceHudNow(st, fromRaf = false) {
  const v = el('#att-video');
  const c = el('#att-overlay');
  const camBox = el('#att-cam');
  if (!v || !c || !v.videoWidth || !v.videoHeight || !st?.box) return;
  const rect = c.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 20) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.round(rect.width * dpr);
  const ch = Math.round(rect.height * dpr);
  if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, cw, ch);

  const vw = v.videoWidth, vh = v.videoHeight;
  const coverScale = Math.max(cw / vw, ch / vh);
  const offX = (cw - vw * coverScale) / 2;
  const offY = (ch - vh * coverScale) / 2;
  const mirror = camBox?.classList.contains('mirror');
  const mapX = (vx) => { const sx = vx * coverScale + offX; return mirror ? (cw - sx) : sx; };
  const mapY = (vy) => vy * coverScale + offY;

  const { box, pts: rawPts, label, color, upperFocus } = st;
  const bx1 = mapX(box.x), bx2 = mapX(box.x + box.width);
  const x = Math.min(bx1, bx2), y = mapY(box.y);
  const w = Math.abs(bx2 - bx1), h = box.height * coverScale;
  const corner = Math.max(16 * dpr, Math.min(28 * dpr, Math.min(w, h) * 0.22));
  const rad = 10 * dpr;

  const isMatched = String(color).includes('150');
  const isUnknown = String(color).includes('hsl(0');
  const hudAccent = isMatched ? '#42ffa8' : isUnknown ? '#ff5c6c' : '#38f2e6';
  const hudGlow = isMatched ? 'rgba(66,255,168,0.42)' : isUnknown ? 'rgba(255,92,108,0.24)' : 'rgba(56,242,230,0.28)';
  const hudMid = isMatched ? 'rgba(66,255,168,0.96)' : isUnknown ? 'rgba(255,92,108,0.85)' : 'rgba(56,242,230,0.90)';
  const hudSoft = isMatched ? 'rgba(66,255,168,0.28)' : 'rgba(56,242,230,0.20)';
  const hudFill = isMatched ? 'rgba(66,255,168,0.16)' : 'rgba(56,242,230,0.12)';
  const lw = Math.max(1.6 * dpr, Math.min(cw, ch) / 245);

  const now = performance.now();
  const isLockPhase = Boolean(isMatched && hudMatchActive);
  let wireAlpha = 0, revealFrac = 1, pulseFrac = 0, overallAlpha = 1;
  if (isLockPhase) {
    const dtM = (fromRaf && hudMatchPaintTs) ? (now - hudMatchPaintTs) : 0;
    if (hudMatchRevealCb && ((dtM >= 520 && hudMatchFrames >= 4) || dtM >= 660)) {
      const cb = hudMatchRevealCb; hudMatchRevealCb = null;
      clearTimeout(hudMatchSafetyTimer); hudMatchSafetyTimer = null;
      cb();
    }
    if (dtM >= 720 && !hudMatchRevealCb) { clearOverlay(); return; }
    if (dtM < 180) {
      const t = dtM / 180;
      revealFrac = 0.35 + 0.65 * (1 - (1 - t) * (1 - t));
      wireAlpha = 0.96 + 0.04 * t;
    } else if (dtM < 520) {
      revealFrac = 1; wireAlpha = 1; pulseFrac = (dtM - 180) / 340;
    } else {
      revealFrac = 1; wireAlpha = Math.max(0, 1 - (dtM - 520) / 200); overallAlpha = wireAlpha;
    }
  }

  const pts = rawPts ? rawPts.map((pt) => ({ x: mapX(pt.x), y: mapY(pt.y) })) : null;
  ctx.save();
  ctx.globalAlpha = overallAlpha;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (isLockPhase && pts && wireAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = wireAlpha * overallAlpha;
    const sweepTop = y - h * 0.28, sweepBot = y + h * 1.15;
    const sweepY = sweepTop + (sweepBot - sweepTop) * revealFrac;
    if (revealFrac < 0.995) { ctx.beginPath(); ctx.rect(0, 0, cw, sweepY); ctx.clip(); }

    if (pts.length >= 106) {
      const p = pts;
      const pick = (idxs) => idxs.map((i) => p[i]);
      const le = p[38], re = p[88];
      const iod = Math.hypot(re.x - le.x, re.y - le.y) || 60;
      const ux = (re.x - le.x) / iod, uy = (re.y - le.y) / iod;
      let vx = -uy, vy = ux;
      if ((p[86].x - (le.x + re.x) / 2) * vx + (p[86].y - (le.y + re.y) / 2) * vy < 0) { vx = -vx; vy = -vy; }

      ctx.strokeStyle = hudSoft; ctx.lineWidth = Math.max(0.75 * dpr, lw * 0.52);
      ctx.beginPath();
      for (const [a, b] of HUD_MESH_106) { ctx.moveTo(p[a].x, p[a].y); ctx.lineTo(p[b].x, p[b].y); }
      ctx.stroke();

      buildSmoothPath(ctx, pick(CONTOUR_JAW_EAR), false); glowStroke(ctx, lw * 1.15, hudGlow, hudMid);
      drawEarContour(ctx, p[9], p[11], p[14], -1, ux, uy, vx, vy, iod, lw * 1.2, hudGlow, hudAccent);
      drawEarContour(ctx, p[25], p[27], p[30], +1, ux, uy, vx, vy, iod, lw * 1.2, hudGlow, hudAccent);
      ctx.fillStyle = hudFill;
      buildSmoothPath(ctx, pick(CONTOUR_LBROW), true); ctx.fill(); glowStroke(ctx, lw * 1.05, hudGlow, hudAccent);
      buildSmoothPath(ctx, pick(CONTOUR_RBROW), true); ctx.fill(); glowStroke(ctx, lw * 1.05, hudGlow, hudAccent);
      buildSmoothPath(ctx, pick(CONTOUR_NOSE_BRIDGE), false); glowStroke(ctx, lw, hudGlow, 'rgba(255,255,255,0.95)');
      buildSmoothPath(ctx, pick(CONTOUR_NOSE_BASE), false); glowStroke(ctx, lw, hudGlow, 'rgba(255,255,255,0.95)');
      ctx.save();
      if (upperFocus) { ctx.setLineDash([Math.max(3, lw * 2.2), Math.max(3, lw * 2.2)]); ctx.globalAlpha *= 0.45; }
      buildSmoothPath(ctx, pick(CONTOUR_MOUTH_OUTER), true); glowStroke(ctx, lw * 1.05, hudGlow, hudMid);
      buildSmoothPath(ctx, pick(CONTOUR_MOUTH_INNER), false); ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = lw * 0.72; ctx.stroke();
      ctx.restore();
      buildSmoothPath(ctx, pick(CONTOUR_LEYE), true); glowStroke(ctx, lw * 1.15, hudGlow, '#ffffff');
      buildSmoothPath(ctx, pick(CONTOUR_REYE), true); glowStroke(ctx, lw * 1.15, hudGlow, '#ffffff');

      const irisR = Math.max(3.6 * dpr, iod * 0.115);
      ctx.strokeStyle = hudAccent; ctx.lineWidth = lw * 0.95;
      for (const pupil of [le, re]) {
        ctx.beginPath(); ctx.arc(pupil.x, pupil.y, irisR, 0, Math.PI * 2); ctx.stroke();
        if (pulseFrac > 0) {
          ctx.save(); ctx.globalAlpha *= (1 - pulseFrac) * 0.85;
          ctx.beginPath(); ctx.arc(pupil.x, pupil.y, irisR * (1 + pulseFrac * 1.35), 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }
      ctx.fillStyle = '#ffffff';
      const dotR = Math.max(1.8 * dpr, lw * 1.1);
      for (const idx of [38, 88, 86, 49, 104, 52, 61, 9, 14, 25, 30, 0]) {
        ctx.beginPath(); ctx.arc(p[idx].x, p[idx].y, dotR, 0, Math.PI * 2); ctx.fill();
      }
    } else if (pts.length >= 68) {
      const p = pts;
      const le = ptAvg(p.slice(36, 42)), re = ptAvg(p.slice(42, 48));
      const iod = Math.hypot(re.x - le.x, re.y - le.y) || 60;
      const ux = (re.x - le.x) / iod, uy = (re.y - le.y) / iod;
      let vx = -uy, vy = ux;
      if ((p[30].x - (le.x + re.x) / 2) * vx + (p[30].y - (le.y + re.y) / 2) * vy < 0) { vx = -vx; vy = -vy; }
      buildSmoothPath(ctx, p.slice(0, 17), false); glowStroke(ctx, lw * 1.15, hudGlow, hudMid);
      drawEarContour(ctx, p[0], p[1], p[3], -1, ux, uy, vx, vy, iod, lw * 1.2, hudGlow, hudAccent);
      drawEarContour(ctx, p[16], p[15], p[13], +1, ux, uy, vx, vy, iod, lw * 1.2, hudGlow, hudAccent);
      buildSmoothPath(ctx, p.slice(17, 22), false); glowStroke(ctx, lw * 1.1, hudGlow, hudAccent);
      buildSmoothPath(ctx, p.slice(22, 27), false); glowStroke(ctx, lw * 1.1, hudGlow, hudAccent);
      buildSmoothPath(ctx, p.slice(27, 31), false); glowStroke(ctx, lw, hudGlow, 'rgba(255,255,255,0.95)');
      buildSmoothPath(ctx, p.slice(31, 36), false); glowStroke(ctx, lw, hudGlow, 'rgba(255,255,255,0.95)');
      buildSmoothPath(ctx, p.slice(48, 60), true); glowStroke(ctx, lw * 1.05, hudGlow, hudMid);
      buildSmoothPath(ctx, p.slice(36, 42), true); glowStroke(ctx, lw * 1.15, hudGlow, '#ffffff');
      buildSmoothPath(ctx, p.slice(42, 48), true); glowStroke(ctx, lw * 1.15, hudGlow, '#ffffff');
    }
    ctx.restore();

    if (revealFrac < 0.995) {
      const bandH = Math.max(16 * dpr, h * 0.14);
      const grad = ctx.createLinearGradient(0, sweepY - bandH, 0, sweepY + 4 * dpr);
      grad.addColorStop(0, 'rgba(46,232,154,0)');
      grad.addColorStop(0.85, 'rgba(46,232,154,0.34)');
      grad.addColorStop(1, 'rgba(255,255,255,0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - 10 * dpr, sweepY - bandH, w + 20 * dpr, bandH + 4 * dpr);
    }
  }

  ctx.strokeStyle = isMatched ? hudAccent : isUnknown ? '#ff5c6c' : 'rgba(56,242,230,0.88)';
  ctx.lineWidth = Math.max(2.2 * dpr, lw * 1.35);
  const corners = [
    [x, y + corner, x, y, x + corner, y],
    [x + w - corner, y, x + w, y, x + w, y + corner],
    [x, y + h - corner, x, y + h, x + corner, y + h],
    [x + w - corner, y + h, x + w, y + h, x + w, y + h - corner],
  ];
  for (const [x0, y0, cx, cy, x1, y1] of corners) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.arcTo(cx, cy, x1, y1, rad); ctx.lineTo(x1, y1); ctx.stroke();
  }

  if (label) {
    const fontPx = Math.round(Math.max(13, Math.min(15, rect.width / 26)) * dpr);
    ctx.font = `600 ${fontPx}px "IBM Plex Sans Thai", sans-serif`;
    const padX = Math.round(fontPx * 0.72);
    const pillH = Math.round(fontPx * 1.75);
    const pillW = Math.ceil(ctx.measureText(label).width + padX * 2);
    const px = Math.max(8 * dpr, Math.min(cw - pillW - 8 * dpr, x + (w - pillW) / 2));
    const py = y > pillH + 14 * dpr ? y - pillH - 10 * dpr : y + h + 10 * dpr;
    ctx.fillStyle = color;
    roundRectPath(ctx, px, py, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px + padX, py + pillH / 2 + 1);
  }
  ctx.restore();
}

function tickHudLoop() {
  hudRafId = null;
  if (!mounted || !hudTarget || !cameraReady || document.hidden) return;
  const now = performance.now();
  if (!hudMatchActive && now - hudTarget.ts > 900) { clearOverlay(); return; }
  if (hudMatchActive) {
    if (!hudMatchPaintTs) hudMatchPaintTs = now;
    hudMatchFrames++;
  }
  if (!hudCurrent || !hudMatchActive) {
    hudCurrent = { ...hudTarget, box: { ...hudTarget.box } };
  }
  renderFaceHudNow(hudCurrent, true);
  if (hudTarget) hudRafId = requestAnimationFrame(tickHudLoop);
}

function drawBoxOverlay(box, label, color) {
  if (hudMatchActive) return;
  if (!box) { clearOverlay(); return; }
  hudTarget = { box: { ...box }, pts: null, label, color, upperFocus: false, ts: performance.now() };
  hudCurrent = { ...hudTarget, box: { ...box } };
  renderFaceHudNow(hudCurrent, false);
  if (!hudRafId) hudRafId = requestAnimationFrame(tickHudLoop);
}

function triggerMatchOverlay(box, pts106, lm68, scale, label, upperFocus = false, onReveal = null) {
  if (hudRafId) { cancelAnimationFrame(hudRafId); hudRafId = null; }
  clearTimeout(hudMatchSafetyTimer);
  const rawPts = Array.isArray(pts106) && pts106.length >= 106 ? pts106 : lm68?.positions || null;
  const pts = rawPts ? rawPts.map((pt) => ({ x: pt.x * scale, y: pt.y * scale })) : null;
  hudMatchActive = true;
  hudMatchPaintTs = 0;
  hudMatchFrames = 0;
  hudMatchRevealCb = onReveal;
  hudTarget = { box: { ...box }, pts, label, color: 'hsl(150 62% 32%)', upperFocus, ts: performance.now() };
  hudCurrent = { ...hudTarget, box: { ...box } };
  renderFaceHudNow(hudCurrent, false);
  hudRafId = requestAnimationFrame(tickHudLoop);
  hudMatchSafetyTimer = setTimeout(() => {
    const cb = hudMatchRevealCb; hudMatchRevealCb = null;
    try { if (cb) cb(); } finally { matchLockPending = false; }
    clearOverlay();
  }, 820);
}

/* ───────────────────────── Attendance Business Logic ───────────────────────── */
function getSelectedCourse() {
  return ATTENDANCE_COURSES.find((c) => c.id === prefs.courseId) || ATTENDANCE_COURSES[0];
}

function ensureValidRoom() {
  const course = getSelectedCourse();
  if (!course.rooms.includes(prefs.room)) {
    prefs.room = course.rooms[0];
    savePrefs();
  }
}

function getSessionRecordMap(date = prefs.date, courseId = prefs.courseId, room = prefs.room) {
  const logs = getAttendanceLogs();
  const map = new Map();
  for (const r of logs) {
    if (r.date === date && r.course_id === courseId && r.room === room) {
      map.set(String(r.student_code), r);
    }
  }
  return map;
}

function recordStudentAttendance(student, { status = prefs.defaultStatus, method = 'face', confidence = 0, note = '' } = {}) {
  const course = getSelectedCourse();
  const room = prefs.room;
  const date = prefs.date;
  const id = makeRecordId(date, course.id, room, student.code);
  const logs = getAttendanceLogs();
  const existingIdx = logs.findIndex((r) => r.id === id);
  const rec = {
    id,
    date,
    time: existingIdx >= 0 && logs[existingIdx].time ? logs[existingIdx].time : nowTimeHM(),
    course_id: course.id,
    course_title: course.title,
    room,
    student_code: String(student.code),
    student_no: student.no ?? '',
    student_name: student.name,
    status,
    method,
    confidence: Math.round(confidence || 0),
    note,
    recorded_by: activeHost?.getCurrentUser?.()?.display_name || 'คุณครูผู้สอน',
    updated_at: Date.now(),
  };
  if (existingIdx >= 0) logs[existingIdx] = rec;
  else logs.unshift(rec);
  saveAttendanceLogs(logs);
  activeHost?.pushAttendanceRecord?.(rec);
  return rec;
}

function deleteStudentAttendance(studentCode) {
  const id = makeRecordId(prefs.date, prefs.courseId, prefs.room, studentCode);
  const logs = getAttendanceLogs().filter((r) => r.id !== id);
  saveAttendanceLogs(logs);
  activeHost?.deleteAttendanceRecord?.(id);
}

function exportCurrentRoomCsv() {
  const course = getSelectedCourse();
  const room = prefs.room;
  const date = prefs.date;
  const roomStudents = students
    .filter((s) => s.room === room)
    .sort((a, b) => (a.no ?? 999) - (b.no ?? 999) || String(a.code).localeCompare(String(b.code)));
  const recMap = getSessionRecordMap(date, course.id, room);

  const statusText = (st) => (st === 'present' ? 'มาเรียน' : st === 'late' ? 'มาสาย' : st === 'leave' ? 'ลา' : 'ขาดเรียน');
  const headers = ['เลขที่', 'เลขประจำตัว', 'ชื่อ-สกุล', 'ห้อง', 'รายวิชา', 'วันที่', 'เวลาเช็คชื่อ', 'สถานะ', 'วิธีเช็คชื่อ', 'ความมั่นใจ (%)', 'หมายเหตุ'];
  const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(csvCell).join(',')];
  for (const s of roomStudents) {
    const r = recMap.get(s.code);
    lines.push([
      s.no ?? '',
      s.code,
      s.name,
      s.room,
      course.title,
      date,
      r?.time || '',
      r ? statusText(r.status) : 'ยังไม่เช็ค',
      r ? (r.method === 'face' ? 'สแกนใบหน้า' : 'เช็คด้วยมือ') : '',
      r?.confidence || '',
      r?.note || '',
    ].map(csvCell).join(','));
  }
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `เช็คชื่อ_${course.short}_${room.replace('/', '-')}_${date}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  activeHost?.toast?.(`ส่งออกไฟล์เช็คชื่อ ${course.short} ห้อง ${room} เรียบร้อย`, 'ok');
}

/* ───────────────────────── Face Capture & Auto-Scan Core ───────────────────────── */
function setCamStatus(text, stateCls = '') {
  const pill = el('#att-cam-status');
  if (!pill) return;
  pill.className = `att-status-pill ${stateCls}`;
  const sp = pill.querySelector('span');
  if (sp) sp.textContent = text;
}

function setFaceStatePill(text = '', warn = false) {
  const p = el('#att-face-pill');
  if (!p) return;
  if (!text) { p.classList.add('hidden'); return; }
  p.textContent = text;
  p.classList.remove('hidden');
  p.classList.toggle('warn', Boolean(warn));
}

function updateDbProgress({ pct = 0, title = '', sub = '', hide = false } = {}) {
  const box = el('#att-db-loader');
  if (!box) return;
  if (hide) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  const t = box.querySelector('[data-ld-title]');
  const s = box.querySelector('[data-ld-sub]');
  const p = box.querySelector('[data-ld-pct]');
  const f = box.querySelector('[data-ld-fill]');
  if (t && title) t.textContent = title;
  if (s && sub) s.textContent = sub;
  if (p) p.textContent = `${Math.round(pct)}%`;
  if (f) f.style.transform = `scaleX(${Math.max(0.04, Math.min(1, pct / 100)).toFixed(3)})`;
}

let rosterAvatarsPromise = null;

function notifyDbViewUpdated() {
  if (!mounted) return;
  if (isStudentsManagerView()) {
    renderStudentsListBody();
    patchStudentsManagerStats();
  } else if (!isStudentKioskView()) {
    renderRosterListOnly();
    patchRosterSummary();
  }
}

async function ensureDbLoaded({ needVectors = true, needAvatars = true } = {}) {
  if (rosterReady && (!needAvatars || avatarsReady) && (!needVectors || dbReady)) return;

  // Phase 1: Roster + Avatars (ultra-fast; needed by both Attendance and Student Manager)
  if (!rosterReady || (needAvatars && !avatarsReady)) {
    if (!rosterAvatarsPromise) {
      rosterAvatarsPromise = (async () => {
        try {
          const [cachedRoster, cachedAvatars] = await Promise.all([
            rosterReady ? null : fastIdbGet(ROSTER_IDB_KEY),
            avatarsReady ? null : fastIdbGet(AVATARS_IDB_KEY),
          ]);

          let buildId = currentDbSig;
          let hadNetwork = false;

          // Fire missing network fetches in parallel!
          const needNetRoster = !rosterReady && !cachedRoster?.data?.rows?.length;
          const needNetAvatars = needAvatars && !avatarsReady && (!cachedAvatars?.buf || (needNetRoster));

          const rosterFetchP = needNetRoster
            ? (() => {
                hadNetwork = true;
                updateDbProgress({ pct: 12, title: 'กำลังเปิดสมุดรายชื่อ 13 ห้อง…', sub: 'โหลดครั้งเดียว เก็บในเครื่องถาวร' });
                return fetchBufferWithProgress(DB_ROSTER_URL, (p) => updateDbProgress({ pct: 8 + p * 0.2 }));
              })()
            : null;
          const avatarsFetchP = needNetAvatars
            ? fetchBufferWithProgress(DB_AVATARS_URL, (p) => {
                if (!needNetRoster) updateDbProgress({ pct: 25 + p * 0.35, title: 'กำลังโหลดรูปโปรไฟล์นักเรียน…', sub: '0.7 MB · โหลดครั้งเดียว' });
              })
            : null;

          if (!rosterReady) {
            if (cachedRoster?.data?.rows?.length) {
              buildId = cachedRoster.buildId || cachedRoster.data.buildId || '';
              applyRosterData(cachedRoster.data);
            } else {
              const rBuf = await rosterFetchP;
              const { header, plainBuf } = await decryptEnvelopeToBuffer(rBuf, DB_VAULT_KEY);
              const data = JSON.parse(new TextDecoder().decode(plainBuf));
              buildId = header.buildId || data.buildId || '';
              fastIdbSet(ROSTER_IDB_KEY, { buildId, data });
              applyRosterData(data);
            }
            notifyDbViewUpdated();
          }

          if (needAvatars && !avatarsReady) {
            if (cachedAvatars?.buf && cachedAvatars.buildId === buildId) {
              applyAvatarsBuffer(cachedAvatars.buf);
            } else {
              hadNetwork = true;
              const aBuf = avatarsFetchP
                ? await avatarsFetchP
                : await fetchBufferWithProgress(DB_AVATARS_URL, (p) => updateDbProgress({ pct: 28 + p * 0.3, title: 'กำลังโหลดรูปโปรไฟล์นักเรียน…', sub: '0.7 MB · โหลดครั้งเดียว' }));
              const { plainBuf } = await decryptEnvelopeToBuffer(aBuf, DB_VAULT_KEY);
              fastIdbSet(AVATARS_IDB_KEY, { buildId, buf: plainBuf });
              applyAvatarsBuffer(plainBuf);
            }
            notifyDbViewUpdated();
          }

          if (!needVectors) {
            updateDbProgress({ hide: true });
          }
        } catch (err) {
          rosterAvatarsPromise = null;
          console.error('Roster/Avatars load error:', err);
          updateDbProgress({ pct: 100, title: 'โหลดรายชื่อไม่สำเร็จ', sub: 'กรุณารีเฟรชหน้าเว็บเพื่อลองใหม่' });
          throw err;
        } finally {
          if (rosterReady && (!needAvatars || avatarsReady)) {
            rosterAvatarsPromise = null;
          }
        }
      })();
    }
    await rosterAvatarsPromise;
  }

  if (!needVectors || dbReady) return;

  // Phase 2: 512-d ArcFace Vectors + Cohort AS-Norm (only when scanning or enrolling faces)
  if (!dbPromise) {
    dbPromise = (async () => {
      try {
        const [cachedVectors, cachedCohort] = await Promise.all([
          fastIdbGet(VECTORS_IDB_KEY),
          fastIdbGet(COHORT_IDB_KEY),
        ]);
        const buildId = currentDbSig;
        let hadNetwork = false;

        if (cachedVectors?.buf && cachedVectors.buildId === buildId) {
          applyVectorsBuffer(cachedVectors.buf, cachedCohort);
        } else {
          hadNetwork = true;
          updateDbProgress({ pct: 62, title: 'กำลังเตรียมโครงหน้า 106 จุด (ArcFace)…', sub: 'ข้อมูล 1.0 MB · ใช้เวลาไม่กี่วินาที' });
          const vBuf = await fetchBufferWithProgress(DB_VECTORS_URL, (p) => updateDbProgress({ pct: 58 + p * 0.38 }));
          const { plainBuf } = await decryptEnvelopeToBuffer(vBuf, DB_VAULT_KEY);
          fastIdbSet(VECTORS_IDB_KEY, { buildId, buf: plainBuf });
          applyVectorsBuffer(plainBuf, null);
        }

        if (hadNetwork) {
          updateDbProgress({ pct: 100, title: `พร้อมสแกนใบหน้าครบ ${students.length} คนแล้ว`, sub: 'บันทึกไว้ในเครื่องแล้ว ครั้งต่อไปเปิดติดทันที' });
          setTimeout(() => updateDbProgress({ hide: true }), 1200);
        } else {
          updateDbProgress({ hide: true });
        }
        notifyDbViewUpdated();
        if (cameraReady) {
          setCamStatus(modelsReady ? 'พร้อมสแกนโครงหน้าอัตโนมัติ' : 'กล้องพร้อมแล้ว · กำลังโหลดโมเดล AI…', 'live');
          scheduleScan(110);
        }
      } catch (err) {
        dbPromise = null;
        console.error('Attendance vectors load error:', err);
        updateDbProgress({ pct: 100, title: 'โหลดฐานข้อมูลโครงหน้าไม่สำเร็จ', sub: 'กรุณารีเฟรชหน้าเว็บเพื่อลองใหม่' });
      }
    })();
  }
  return dbPromise;
}

async function detectFaceOnCanvas(canvas, forceDual = false) {
  if (!faceapi || !tinyNetReady) return null;
  const tinyInput = tfBackendMode === 'cpu' ? 160 : 224;
  const tinyOpts = new faceapi.TinyFaceDetectorOptions({ inputSize: tinyInput, scoreThreshold: 0.22 });
  const ssdOpts = ssdNetReady ? new faceapi.SsdMobilenetv1Options({ minConfidence: 0.22 }) : null;
  try {
    let det = null;
    if (forceDual && ssdOpts && tfBackendMode !== 'cpu') {
      det = await faceapi.detectSingleFace(canvas, ssdOpts).withFaceLandmarks();
      if (!det) det = await faceapi.detectSingleFace(canvas, tinyOpts).withFaceLandmarks();
    } else {
      det = await faceapi.detectSingleFace(canvas, tinyOpts).withFaceLandmarks();
      if (!det && forceDual && ssdOpts && tfBackendMode !== 'cpu') {
        det = await faceapi.detectSingleFace(canvas, ssdOpts).withFaceLandmarks();
      }
    }
    return det;
  } catch (err) {
    if (tfBackendMode !== 'cpu') {
      await switchTfToCpu(err?.message || 'detect_err');
      try {
        return await faceapi.detectSingleFace(canvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.22 })).withFaceLandmarks();
      } catch { return null; }
    }
    return null;
  }
}

function cropLiveThumb(srcCanvas, box) {
  try {
    const side = Math.max(box.width, box.height) * 1.45;
    const sx = Math.max(0, Math.min(srcCanvas.width - side, box.x + box.width / 2 - side / 2));
    const sy = Math.max(0, Math.min(srcCanvas.height - side, box.y + box.height / 2 - side / 2));
    const tc = document.createElement('canvas');
    tc.width = 160; tc.height = 160;
    tc.getContext('2d').drawImage(srcCanvas, sx, sy, Math.min(side, srcCanvas.width), Math.min(side, srcCanvas.height), 0, 0, 160, 160);
    return tc.toDataURL('image/jpeg', 0.8);
  } catch { return ''; }
}

async function analyzeCanvasFace(srcCanvas, srcCtx, { forceInstant = false, isPhoto = false, overlayScale = 1 } = {}) {
  if (!detectorReady && !isPhoto) return null;
  const targetW = srcCanvas.width, targetH = srcCanvas.height;
  autoEnhanceOffscreen(srcCtx, targetW, targetH);

  const det = await detectFaceOnCanvas(srcCanvas, forceInstant || isPhoto);
  if (!det) {
    if (!isPhoto) {
      emptyFrames++;
      if (tfBackendMode !== 'cpu' && avgCanvasBrightness(srcCtx, targetW, targetH) >= 18) {
        emptyBrightFrames++;
        if (emptyBrightFrames >= 12) { emptyBrightFrames = 0; await switchTfToCpu('silent_webgl'); }
      }
      prevCenter = null; prevDesc = null; prevWideDesc = null; prevUpperDesc = null;
      candidate = { code: null, n: 0 };
      if (!matchLockPending) drawBoxOverlay(null);
      setFaceStatePill('');
    }
    return null;
  }

  emptyFrames = 0; emptyBrightFrames = 0;
  const sb = det.detection.box;
  const fullBox = { x: sb.x * overlayScale, y: sb.y * overlayScale, width: sb.width * overlayScale, height: sb.height * overlayScale };
  const minSide = Math.min(targetW, targetH);
  if (!isPhoto && sb.width < minSide * 0.08) {
    if (!matchLockPending) drawBoxOverlay(fullBox, 'ขยับเข้ามาใกล้อีกนิด', 'hsl(36 90% 44%)');
    return null;
  }
  if (!arcSess || !dbReady) {
    if (!isPhoto && !matchLockPending) drawBoxOverlay(fullBox, 'กำลังเปิดระบบจดจำใบหน้า…', 'hsl(182 88% 36%)');
    return null;
  }

  const sharp = faceSharpness(srcCtx, sb, targetW, targetH);
  if (!forceInstant && !isPhoto && sharp < 7) {
    if (!matchLockPending) drawBoxOverlay(fullBox, 'นิ่งสักครู่…', 'hsl(36 90% 44%)');
    return null;
  }

  let pts106 = null;
  if (lm106Sess) {
    try { pts106 = await detect106FromCanvas(srcCanvas, sb); } catch { pts106 = null; }
  }
  const pts5 = pts106 ? get5Pts106(pts106) : get5PtsFrom68(det.landmarks);
  const pts3 = pts106 ? get3Pts106(pts106) : get3PtsFrom68(det.landmarks);
  const analysis = pts106 ? analyze106Face(pts106) : analyze68Face(det.landmarks);

  if (!isPhoto && analysis?.fullyBlinking && !analysis?.smiling && !forceInstant) {
    if (!matchLockPending) drawBoxOverlay(fullBox, 'กำลังตรวจดวงตา…', 'hsl(197 72% 40%)');
    return null;
  }

  const lowerOccluded = detectLowerOcclusion(srcCtx, pts106, det.landmarks, sb, targetW, targetH);
  const mouthActive = Boolean(lowerOccluded || analysis?.smiling || analysis?.mouthMoving);
  const squinting = Boolean(analysis?.squinting || analysis?.smiling);
  if (!isPhoto) {
    if (lowerOccluded) setFaceStatePill('ตรวจพบแมสก์ · โหมดสแกนช่วงตา/คิ้ว', true);
    else if (pts106) setFaceStatePill('106 จุด · ตา คิ้ว จมูก ปาก หู', false);
    else setFaceStatePill('โครงหน้า · ตา คิ้ว จมูก ปาก หู', false);
  }

  const fullPts = mouthActive ? pts3 : pts5;
  const fullDst = mouthActive ? ARC_DST_UPPER : ARC_DST;
  const wideDst = mouthActive ? ARC_WIDE_UPPER : ARC_WIDE;
  const raw = await embedArcFaceAligned(srcCanvas, fullPts, fullDst, { flip: false, maskLower: false });
  if (!raw) return null;

  const cx = sb.x + sb.width / 2, cy = sb.y + sb.height / 2;
  const samePos = !forceInstant && !isPhoto && prevCenter && Math.hypot(cx - prevCenter.x, cy - prevCenter.y) < minSide * 0.22;
  if (!samePos) { prevDesc = null; prevWideDesc = null; prevUpperDesc = null; }
  const qWeight = Math.max(0.48, Math.min(0.82, (Math.min(sharp, 80) / 80) * (analysis?.frontalScore || 0.85)));
  let query = samePos && prevDesc ? blendUnitVec(prevDesc, raw, qWeight) : raw;
  if (!isPhoto) { prevDesc = Float32Array.from(query); prevCenter = { x: cx, y: cy }; }

  const geoOpts = { includeMouth: !mouthActive, includeEyeHeight: !squinting };
  let best = bestMatch(query, analysis?.geo || null, 'full', geoOpts);
  let liveWideVec = null, liveUpperVec = null;

  const isLandslide = !isPhoto && !lowerOccluded && best.s && best.cos >= 0.52 && best.z >= 4.65 && best.margin >= 1.35;
  if (!isLandslide && (forceInstant || isPhoto || lowerOccluded || mouthActive || best.cos >= 0.16 || best.z >= 2.2)) {
    let uVec = upperRefStudentIdx.length ? await embedArcFaceAligned(srcCanvas, pts3, ARC_DST_UPPER, { flip: false, maskLower: true }) : null;
    if (uVec) {
      if (samePos && prevUpperDesc) uVec = blendUnitVec(prevUpperDesc, uVec, qWeight);
      if (!isPhoto) prevUpperDesc = Float32Array.from(uVec);
      liveUpperVec = encodeVecQ16(uVec);
    }

    let fastUpper = false;
    if (lowerOccluded && uVec) {
      const uq = bestMatch(uVec, analysis?.geo || null, 'upper', { includeMouth: false, includeEyeHeight: !squinting });
      if (uq.s && uq.cos >= 0.44 && uq.z >= 4.10 && uq.margin >= 1.05) { best = uq; fastUpper = true; }
    }
    if (!fastUpper) {
      let wVec = wideRefStudentIdx.length ? await embedArcFaceAligned(srcCanvas, fullPts, wideDst, { flip: false, maskLower: false }) : null;
      if (wVec) {
        if (samePos && prevWideDesc) wVec = blendUnitVec(prevWideDesc, wVec, qWeight);
        if (!isPhoto) prevWideDesc = Float32Array.from(wVec);
        liveWideVec = encodeVecQ16(wVec);
      }
      let fVec = query;
      let unified = bestUnifiedMatch(fVec, wVec, uVec, analysis?.geo || null, { mouthActive, lowerOccluded, squinting });

      if (forceInstant || isPhoto || (unified.s && unified.cos >= 0.28 && (unified.cos < 0.42 || unified.z < 4.05 || unified.margin < 1.05))) {
        const [rawFlip, uFlip] = await Promise.all([
          embedArcFaceAligned(srcCanvas, fullPts, fullDst, { flip: true, maskLower: false }),
          uVec ? embedArcFaceAligned(srcCanvas, pts3, ARC_DST_UPPER, { flip: true, maskLower: true }) : Promise.resolve(null),
        ]);
        if (rawFlip) {
          fVec = blendUnitVec(query, rawFlip, 0.5);
        }
        if (uVec && uFlip) {
          uVec = blendUnitVec(uVec, uFlip, 0.5);
          liveUpperVec = encodeVecQ16(uVec);
        }
        if (rawFlip || uFlip) {
          unified = bestUnifiedMatch(fVec, wVec, uVec, analysis?.geo || null, { mouthActive, lowerOccluded, squinting });
        }
      }
      if (unified.s && (lowerOccluded || mouthActive || isPhoto || unified.z >= best.z - 0.15 || forceInstant)) {
        best = unified;
        query = fVec;
      }
    }
  }

  lastLiveFace = {
    desc: encodeVecQ16(query),
    wideDesc: liveWideVec,
    upperDesc: liveUpperVec,
    geo: analysis?.geo || null,
    photo: cropLiveThumb(srcCanvas, sb),
    ts: Date.now(),
  };

  const isUpper = best.channel === 'upper';
  const isUnified = best.channel === 'unified';
  const snapBoost = (forceInstant || isPhoto) ? 0.02 : 0;
  const minCos = Math.max(0.30, (isUnified ? 0.35 : isUpper ? 0.36 : 0.38) - snapBoost);
  const minZ = Math.max(3.2, (isUnified ? 3.65 : isUpper ? 3.70 : 3.75) - ((forceInstant || isPhoto) ? 0.15 : 0));
  const minMargin = isUnified ? 0.80 : isUpper ? 0.82 : 0.85;

  const veryStrong = best.s && best.cos >= 0.46 && best.z >= 4.25 && best.margin >= 1.10;
  const appearRescue = best.s && (
    (best.agreeFU && best.cos >= 0.30 && best.z >= 3.75 && best.margin >= 1.05)
    || (best.cos >= 0.31 && best.z >= 4.10 && best.margin >= 1.25)
  );
  const verified = Boolean((best.s && best.cos >= minCos && best.z >= minZ && best.margin >= minMargin) || appearRescue);
  const conf = Math.max(55, Math.min(99, Math.round(52 + Math.max(0, best.cos) * 72 + Math.min(18, Math.max(0, best.z - 2.5) * 4))));

  return { verified, veryStrong, best, conf, fullBox, pts106, lm68: det.landmarks, overlayScale, lowerOccluded };
}

function handleMatchedStudent(student, conf, { fromPhoto = false, box = null, pts106 = null, lm68 = null, overlayScale = 1, lowerOccluded = false } = {}) {
  const mismatchRoom = student.room !== prefs.room;
  const kiosk = isStudentKioskView();
  const autoSaveNow = kiosk ? true : prefs.autoRecord;
  const recMap = getSessionRecordMap();
  const alreadyRec = recMap.get(student.code);

  const revealCard = () => {
    matchLockPending = false;
    let autoSaved = false;
    let savedRec = alreadyRec || null;

    if (autoSaveNow && !mismatchRoom) {
      if (!alreadyRec) {
        savedRec = recordStudentAttendance(student, {
          status: kiosk ? 'present' : prefs.defaultStatus,
          method: 'face',
          confidence: conf,
        });
        autoSaved = true;
      }
      cooldownMap.set(student.code, Date.now() + 18000);
    }

    lockedStudent = {
      student,
      conf,
      mismatchRoom,
      alreadyRec,
      savedRec,
      autoSaved,
      method: fromPhoto ? 'photo' : 'face',
    };
    playBeep(!mismatchRoom, prefs.sound);
    renderMatchCard();
    if (!kiosk) {
      if (prefs.rosterFilter === 'all') {
        patchSingleRosterRow(student.code);
        patchRosterSummary();
      } else {
        renderRosterListOnly();
        patchRosterSummary();
      }
    }

    clearTimeout(autoUnlockTimer);
    if (autoSaveNow && !mismatchRoom) {
      autoUnlockTimer = setTimeout(() => {
        if (lockedStudent?.student?.code === student.code) {
          unlockNextScan();
        }
      }, kiosk ? 2400 : 2200);
    }
  };

  if (box && !fromPhoto) {
    matchLockPending = true;
    const label = mismatchRoom
      ? `${student.name} (${student.room} · ต่างห้อง)`
      : `${student.name} · ${conf}%`;
    triggerMatchOverlay(box, pts106, lm68, overlayScale, label, lowerOccluded, revealCard);
  } else {
    revealCard();
  }
}

function unlockNextScan() {
  clearTimeout(autoUnlockTimer);
  lockedStudent = null;
  candidate = { code: null, n: 0 };
  consecutiveNoFace = 0;
  prevDesc = null; prevWideDesc = null; prevUpperDesc = null; prevCenter = null;
  clearOverlay();
  renderMatchCard();
  if (cameraReady) scheduleScan(140);
}

function onDocVisibilityChange() {
  if (!mounted || !cameraReady) return;
  if (document.hidden) {
    clearTimeout(scanLoopTimer);
    scanLoopTimer = null;
  } else if (!lockedStudent && !matchLockPending) {
    consecutiveNoFace = 0;
    scheduleScan(160);
  }
}

function scheduleScan(ms) {
  clearTimeout(scanLoopTimer);
  if (!mounted || !cameraReady || document.hidden) return;
  scanLoopTimer = setTimeout(() => requestAnimationFrame(runScanStep), ms);
}

async function runScanStep() {
  if (!mounted || !cameraReady || document.hidden || scanBusy) return;
  if (matchLockPending || hudMatchActive || lockedStudent) return;
  const v = el('#att-video');
  if (!v || v.readyState < 2 || !v.videoWidth) { scheduleScan(240); return; }

  scanBusy = true;
  let sawFace = false;
  try {
    const targetW = isTouchMobile() ? 360 : 432;
    const scale = targetW / v.videoWidth;
    const targetH = Math.round(v.videoHeight * scale);
    if (workCanvas.width !== targetW || workCanvas.height !== targetH) {
      workCanvas.width = targetW; workCanvas.height = targetH;
    }
    workCtx.drawImage(v, 0, 0, targetW, targetH);

    const res = await analyzeCanvasFace(workCanvas, workCtx, { forceInstant: false, isPhoto: false, overlayScale: 1 / scale });
    if (res) {
      sawFace = true;
      consecutiveNoFace = 0;
    } else {
      consecutiveNoFace = Math.min(40, consecutiveNoFace + 1);
    }

    if (res?.verified && res.best?.s) {
      const s = res.best.s;
      const coolUntil = cooldownMap.get(s.code) || 0;
      const autoMode = isStudentKioskView() || prefs.autoRecord;
      if (Date.now() < coolUntil && autoMode && s.room === prefs.room) {
        drawBoxOverlay(res.fullBox, `${s.name} · เช็คชื่อแล้ว`, 'hsl(150 62% 32%)');
      } else {
        if (candidate.code === s.code) candidate.n++;
        else candidate = { code: s.code, n: 1 };
        const needFrames = res.veryStrong ? 1 : 2;
        if (candidate.n >= needFrames) {
          candidate = { code: null, n: 0 };
          handleMatchedStudent(s, res.conf, {
            box: res.fullBox,
            pts106: res.pts106,
            lm68: res.lm68,
            overlayScale: res.overlayScale,
            lowerOccluded: res.lowerOccluded,
          });
          return;
        }
        drawBoxOverlay(res.fullBox, `กำลังยืนยัน ${s.name}…`, 'hsl(172 78% 36%)');
      }
    } else if (res?.best && !res.verified) {
      drawBoxOverlay(res.fullBox, 'ยังไม่พบข้อมูลใบหน้าในระบบ', 'hsl(0 72% 48%)');
    }
  } catch (err) {
    console.warn('Scan tick error:', err);
  } finally {
    scanBusy = false;
    if (mounted && cameraReady && !lockedStudent && !matchLockPending) {
      // Adaptive polling: snappy when a face is visible, cool & battery-friendly when idle
      const mobile = isTouchMobile();
      const nextMs = sawFace
        ? (mobile ? 165 : 125)
        : consecutiveNoFace > 8
          ? (mobile ? 320 : 250)
          : (mobile ? 210 : 165);
      scheduleScan(nextMs);
    }
  }
}

async function startCamera() {
  stopCamera(false);
  const v = el('#att-video');
  const camBox = el('#att-cam');
  if (!v) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    setCamStatus('เบราว์เซอร์ไม่รองรับกล้อง · กด "อัปโหลดรูป" แทนได้', 'err');
    return;
  }
  setCamStatus('กำลังเปิดกล้อง…', 'warn');
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: prefs.facing }, width: { ideal: 960 }, height: { ideal: 720 } },
      audio: false,
    });
    if (!mounted || isStudentsManagerView()) { stopCamera(false); return; }
    v.srcObject = stream;
    await v.play();
    cameraReady = true;
    consecutiveNoFace = 0;
    camBox?.classList.toggle('mirror', prefs.mirror && prefs.facing === 'user');
    camBox?.classList.add('live');
    const btnCam = el('#att-btn-cam');
    if (btnCam) btnCam.textContent = 'ปิดกล้อง';
    setCamStatus(
      modelsReady && dbReady ? 'พร้อมสแกนโครงหน้าอัตโนมัติ' : 'กล้องเปิดแล้ว · กำลังโหลด AI & รายชื่อ…',
      'live',
    );
    scheduleScan(200);
  } catch {
    cameraReady = false;
    setCamStatus('ยังไม่ได้อนุญาตกล้อง · กด "เปิดกล้อง" หรือ "อัปโหลดรูป"', 'warn');
  }
}

function stopCamera(updateUi = true) {
  clearTimeout(scanLoopTimer); scanLoopTimer = null;
  clearTimeout(autoUnlockTimer); autoUnlockTimer = null;
  clearOverlay();
  cameraReady = false;
  if (stream) {
    stream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
    stream = null;
  }
  const v = el('#att-video');
  if (v) v.srcObject = null;
  el('#att-cam')?.classList.remove('live');
  if (updateUi) {
    const btnCam = el('#att-btn-cam');
    if (btnCam) btnCam.textContent = 'เปิดกล้องสแกน';
    setCamStatus('ปิดกล้องอยู่ · กดปุ่ม "เปิดกล้องสแกน" เพื่อเริ่ม', '');
  }
}

async function snapNow() {
  if (!cameraReady || !dbReady || !arcSess) {
    activeHost?.toast?.('กรุณารอโหลดระบบ AI และเปิดกล้องก่อนครับ', 'err');
    return;
  }
  const v = el('#att-video');
  if (!v?.videoWidth) return;
  const targetW = 540;
  const scale = targetW / v.videoWidth;
  const targetH = Math.round(v.videoHeight * scale);
  workCanvas.width = targetW; workCanvas.height = targetH;
  workCtx.drawImage(v, 0, 0, targetW, targetH);
  setCamStatus('กำลังวิเคราะห์ภาพละเอียด…', 'warn');
  const res = await analyzeCanvasFace(workCanvas, workCtx, { forceInstant: true, isPhoto: false, overlayScale: 1 / scale });
  setCamStatus('พร้อมสแกนโครงหน้าอัตโนมัติ', 'live');
  if (res?.verified && res.best?.s) {
    handleMatchedStudent(res.best.s, res.conf, {
      box: res.fullBox, pts106: res.pts106, lm68: res.lm68, overlayScale: res.overlayScale, lowerOccluded: res.lowerOccluded,
    });
  } else {
    playBeep(false, prefs.sound);
    activeHost?.toast?.('ยังไม่พบใบหน้าที่ตรงในระบบ ลองขยับหน้าตรงและมีแสงพอครับ', 'err');
  }
}

async function scanPhotoFile(file) {
  if (!file) return;
  if (!dbReady || !modelsReady) {
    activeHost?.toast?.('กำลังเตรียมระบบ AI สักครู่…', '');
    await Promise.all([ensureDbLoaded({ needVectors: true }), preloadModels()]);
  }
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = imgUrl;
    });
    const maxW = 720;
    const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
    workCanvas.width = Math.round(img.naturalWidth * scale);
    workCanvas.height = Math.round(img.naturalHeight * scale);
    workCtx.drawImage(img, 0, 0, workCanvas.width, workCanvas.height);
    const res = await analyzeCanvasFace(workCanvas, workCtx, { forceInstant: true, isPhoto: true, overlayScale: 1 });
    if (res?.verified && res.best?.s) {
      handleMatchedStudent(res.best.s, res.conf, { fromPhoto: true });
    } else {
      playBeep(false, prefs.sound);
      activeHost?.toast?.('ไม่พบใบหน้าที่ตรงในระบบจากรูปนี้ครับ', 'err');
    }
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

async function enrollFaceForStudent(student, file, { silentToast = false } = {}) {
  if (!file || !student) return false;
  if (!modelsReady || !arcSess) {
    if (!silentToast) activeHost?.toast?.('กำลังโหลดโมเดล AI เพื่อสกัดโครงหน้า…', '');
    await preloadModels();
  }
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const im = new Image(); im.onload = () => resolve(im); im.onerror = reject; im.src = imgUrl;
    });
    const maxW = 720;
    const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
    workCanvas.width = Math.round(img.naturalWidth * scale);
    workCanvas.height = Math.round(img.naturalHeight * scale);
    workCtx.drawImage(img, 0, 0, workCanvas.width, workCanvas.height);
    autoEnhanceOffscreen(workCtx, workCanvas.width, workCanvas.height);
    const det = await detectFaceOnCanvas(workCanvas, true);
    if (!det) {
      activeHost?.toast?.('ไม่พบใบหน้าชัดเจนในรูป กรุณาใช้รูปหน้าตรงครับ', 'err');
      return false;
    }
    const sb = det.detection.box;
    let pts106 = null;
    if (lm106Sess) { try { pts106 = await detect106FromCanvas(workCanvas, sb); } catch {} }
    const pts5 = pts106 ? get5Pts106(pts106) : get5PtsFrom68(det.landmarks);
    const pts3 = pts106 ? get3Pts106(pts106) : get3PtsFrom68(det.landmarks);
    const analysis = pts106 ? analyze106Face(pts106) : analyze68Face(det.landmarks);
    const [eFull, eFullFlip, eWide, eUpper] = await Promise.all([
      embedArcFaceAligned(workCanvas, pts5, ARC_DST, { flip: false }),
      embedArcFaceAligned(workCanvas, pts5, ARC_DST, { flip: true }),
      embedArcFaceAligned(workCanvas, pts5, ARC_WIDE, { flip: false }),
      embedArcFaceAligned(workCanvas, pts3, ARC_DST_UPPER, { flip: false, maskLower: true }),
    ]);
    if (!eFull) { activeHost?.toast?.('สกัดโครงหน้าไม่สำเร็จ', 'err'); return false; }
    const fused = eFullFlip ? blendUnitVec(eFull, eFullFlip, 0.5) : eFull;
    const photo = cropLiveThumb(workCanvas, sb);
    const map = getCustomFaces();
    const prev = map[student.code] || { code: student.code, d: [], w: [], u: [], g: null, photo: '' };
    prev.d = [...(prev.d || []).slice(-3), encodeVecQ16(fused)];
    if (eWide) prev.w = [...(prev.w || []).slice(-2), encodeVecQ16(eWide)];
    if (eUpper) prev.u = [...(prev.u || []).slice(-2), encodeVecQ16(eUpper)];
    if (analysis?.geo?.length === 18) prev.g = analysis.geo;
    if (photo) prev.photo = photo;
    prev.updated_at = Date.now();
    map[student.code] = prev;
    setCustomFaces(map);
    rebuildStudentIndex(null);
    activeHost?.pushFaceOverride?.(prev);
    notifyDbViewUpdated();
    if (!silentToast) activeHost?.toast?.(`บันทึกโครงหน้าให้ ${student.name} แล้ว พร้อมสแกนได้ทันที!`, 'ok');
    return true;
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

/* ───────────────────────── Match Result Card (Kiosk vs Teacher) ───────────────────────── */
function renderMatchCard() {
  const slot = el('#att-match-slot');
  if (!slot) return;
  const kiosk = isStudentKioskView();

  if (!lockedStudent) {
    if (kiosk) {
      slot.innerHTML = `
        <div class="att-kiosk-hint">
          <span class="att-kiosk-pulse"></span>
          <span>มองตรงที่กล้องเพื่อสแกนเช็คชื่อห้อง <b>${esc(prefs.room)}</b></span>
        </div>
      `;
    } else {
      slot.innerHTML = `
        <div class="att-match-idle">
          <div class="att-match-idle-ic">✨</div>
          <div>
            <b>พร้อมสแกนเช็คชื่อห้อง ${esc(prefs.room)}</b>
            <p class="muted sm">ให้นักเรียนมองตรงที่กล้อง ระบบจะจับโครงหน้า 106 จุดและเช็คชื่อให้อัตโนมัติ (รองรับหน้าปกติ ยิ้ม และใส่แมสก์)</p>
          </div>
        </div>
      `;
    }
    return;
  }

  const { student, conf, mismatchRoom, alreadyRec, savedRec, autoSaved } = lockedStudent;
  const st = savedRec?.status || alreadyRec?.status || prefs.defaultStatus;

  // Student Pure-Scan Kiosk: clean single-person confirmation only (zero admin controls!)
  if (kiosk) {
    const timeStr = savedRec?.time || alreadyRec?.time || nowTimeHM();
    if (mismatchRoom) {
      const stuCourse = ATTENDANCE_COURSES.find((c) => c.rooms.includes(student.room));
      slot.innerHTML = `
        <div class="att-match-card is-warn att-kiosk-card">
          <img class="att-match-av" src="${esc(avatarUrlOf(student))}" alt="${esc(student.name)}" />
          <div class="att-match-info">
            <span class="badge warn">ต่างห้อง (${esc(student.room)} ≠ ${esc(prefs.room)})</span>
            <h3>${esc(student.name)}</h3>
            <div class="muted sm">คุณอยู่ห้อง ${esc(student.room)} · เลขที่ ${student.no ?? '-'}</div>
            <div class="att-match-btns">
              ${stuCourse ? `<button type="button" class="btn xs primary" id="att-k-switch">สลับไปห้อง ${esc(student.room)}</button>` : ''}
              <button type="button" class="btn xs ghost" id="att-m-next">สแกนใหม่</button>
            </div>
          </div>
        </div>
      `;
      slot.querySelector('#att-k-switch')?.addEventListener('click', () => {
        if (stuCourse) {
          prefs.courseId = stuCourse.id;
          prefs.room = student.room;
          savePrefs();
          lockedStudent = null;
          renderShell();
        }
      });
      slot.querySelector('#att-m-next')?.addEventListener('click', unlockNextScan);
      return;
    }

    slot.innerHTML = `
      <div class="att-match-card is-ok att-kiosk-card">
        <img class="att-match-av" src="${esc(avatarUrlOf(student))}" alt="${esc(student.name)}" />
        <div class="att-match-info">
          <div class="row-wrap" style="gap:6px;">
            <span class="badge ok">${alreadyRec && !autoSaved ? `เช็คชื่อไปแล้วเมื่อ ${esc(timeStr)}` : `✓ เช็คชื่อสำเร็จ · ${esc(timeStr)}`}</span>
          </div>
          <h3>${esc(student.name)}</h3>
          <div class="muted sm">ห้อง ${esc(student.room)} · เลขที่ ${student.no ?? '-'}</div>
        </div>
      </div>
    `;
    return;
  }

  // Teacher Mode: full match card with late/undo/next controls
  const badgeTxt = mismatchRoom
    ? `ต่างห้อง (${student.room} ≠ ${prefs.room})`
    : autoSaved
      ? (st === 'late' ? 'เช็คชื่อแล้ว · มาสาย' : 'เช็คชื่อสำเร็จ · มาเรียน')
      : alreadyRec
        ? `เช็คชื่อไปแล้วเมื่อ ${alreadyRec.time}`
        : 'สแกนพบตัวตนแล้ว · รอยืนยัน';

  slot.innerHTML = `
    <div class="att-match-card ${mismatchRoom ? 'is-warn' : 'is-ok'}">
      <img class="att-match-av" src="${esc(avatarUrlOf(student))}" alt="${esc(student.name)}" />
      <div class="att-match-info">
        <div class="row-wrap" style="gap:6px;">
          <span class="badge ${mismatchRoom ? 'warn' : 'ok'}">${esc(badgeTxt)}</span>
          <span class="badge pri">ความมั่นใจ ${conf}%</span>
        </div>
        <h3>${esc(student.name)}</h3>
        <div class="muted sm">ห้อง ${esc(student.room)} · เลขที่ ${student.no ?? '-'} · รหัส ${esc(student.code)}</div>
        <div class="att-match-btns">
          ${(!autoSaved || mismatchRoom) ? `
            <button type="button" class="btn xs primary" id="att-m-present">บันทึกมาเรียน (${esc(prefs.room)})</button>
            <button type="button" class="btn xs" id="att-m-late">มาสาย</button>
          ` : `
            <button type="button" class="btn xs" id="att-m-late">เปลี่ยนเป็นมาสาย</button>
            <button type="button" class="btn xs ghost" id="att-m-undo">ยกเลิก</button>
          `}
          <button type="button" class="btn xs ghost" id="att-m-next">สแกนคนถัดไป →</button>
        </div>
      </div>
    </div>
  `;

  slot.querySelector('#att-m-present')?.addEventListener('click', () => {
    const rec = recordStudentAttendance(student, { status: 'present', method: 'face', confidence: conf, note: mismatchRoom ? `ตัวจริงอยู่ ${student.room}` : '' });
    cooldownMap.set(student.code, Date.now() + 18000);
    activeHost?.toast?.(`เช็คชื่อ ${student.name} (มาเรียน) เรียบร้อย`, 'ok');
    lockedStudent = { ...lockedStudent, savedRec: rec, autoSaved: true, mismatchRoom: false };
    renderRosterListOnly();
    patchRosterSummary();
    unlockNextScan();
  });
  slot.querySelector('#att-m-late')?.addEventListener('click', () => {
    const rec = recordStudentAttendance(student, { status: 'late', method: 'face', confidence: conf, note: mismatchRoom ? `ตัวจริงอยู่ ${student.room}` : '' });
    cooldownMap.set(student.code, Date.now() + 18000);
    activeHost?.toast?.(`บันทึก ${student.name} เป็น "มาสาย" แล้ว`, 'ok');
    lockedStudent = { ...lockedStudent, savedRec: rec, autoSaved: true };
    renderRosterListOnly();
    patchRosterSummary();
    unlockNextScan();
  });
  slot.querySelector('#att-m-undo')?.addEventListener('click', () => {
    deleteStudentAttendance(student.code);
    cooldownMap.delete(student.code);
    activeHost?.toast?.(`ยกเลิกเช็คชื่อ ${student.name} แล้ว`);
    renderRosterListOnly();
    patchRosterSummary();
    unlockNextScan();
  });
  slot.querySelector('#att-m-next')?.addEventListener('click', unlockNextScan);
}

/* ───────────────────────── Zero-Teardown Teacher Roll-Call Roster ───────────────────────── */
function getRoomStudentsSorted(room = prefs.room) {
  return students
    .filter((s) => s.room === room)
    .sort((a, b) => (a.no ?? 999) - (b.no ?? 999) || String(a.code).localeCompare(String(b.code)));
}

function computeRoomStats() {
  const course = getSelectedCourse();
  const roomStudents = getRoomStudentsSorted(prefs.room);
  const recMap = getSessionRecordMap(prefs.date, course.id, prefs.room);
  let cntPresent = 0, cntLate = 0, cntLeave = 0, cntAbsent = 0;
  for (let i = 0; i < roomStudents.length; i++) {
    const r = recMap.get(roomStudents[i].code);
    if (!r) continue;
    if (r.status === 'present') cntPresent++;
    else if (r.status === 'late') cntLate++;
    else if (r.status === 'leave') cntLeave++;
    else if (r.status === 'absent') cntAbsent++;
  }
  const total = roomStudents.length;
  const checkedTotal = cntPresent + cntLate;
  const unchecked = Math.max(0, total - cntPresent - cntLate - cntLeave - cntAbsent);
  const pct = total ? Math.round((checkedTotal / total) * 100) : 0;
  return { course, roomStudents, recMap, cntPresent, cntLate, cntLeave, cntAbsent, total, checkedTotal, unchecked, pct };
}

function patchRosterSummary() {
  const panel = el('#att-roster-panel');
  if (!panel) return;
  const st = computeRoomStats();
  const setText = (sel, val) => { const n = panel.querySelector(sel); if (n) n.textContent = String(val); };
  setText('[data-kpi="present"]', st.cntPresent);
  setText('[data-kpi="late"]', st.cntLate);
  setText('[data-kpi="leave"]', st.cntLeave);
  setText('[data-kpi="absent"]', st.unchecked + st.cntAbsent);
  setText('[data-prog-title]', `${st.course.short} · ห้อง ${prefs.room} (${st.total} คน)`);
  setText('[data-prog-pct]', `เข้าเรียน ${st.checkedTotal}/${st.total} คน (${st.pct}%)`);
  const bar = panel.querySelector('[data-prog-fill]');
  if (bar) bar.style.transform = `scaleX(${(st.pct / 100).toFixed(3)})`;
  setText('[data-rf="all"]', `ทั้งหมด (${st.total})`);
  setText('[data-rf="unchecked"]', `ยังไม่เช็ค (${st.unchecked})`);
  setText('[data-rf="checked"]', `เช็คแล้ว (${st.checkedTotal})`);
  setText('[data-rf="issue"]', `สาย/ลา/ขาด (${st.cntLate + st.cntLeave + st.cntAbsent})`);
}

function buildRosterRowHtml(s, r, isAdmin) {
  const st = r?.status || '';
  const noFace = dbReady && !(s.d && s.d.length);
  return `
    <div class="att-stu-row ${st ? `st-${st}` : ''}" data-stu-code="${esc(s.code)}">
      <span class="att-stu-no num">${s.no ?? '-'}</span>
      <img class="att-stu-av" src="${esc(avatarUrlOf(s))}" alt="" loading="lazy" decoding="async" />
      <div class="att-stu-meta">
        <div class="att-stu-name">${esc(s.name)} ${noFace ? '<span class="badge warn" style="font-size:10px;padding:1px 6px;">ยังไม่มีรูปหน้า</span>' : ''}</div>
        <div class="att-stu-sub muted" data-stu-sub>
          รหัส ${esc(s.code)}${r ? ` · <b>${esc(r.time)}</b> (${r.method === 'face' ? `สแกนหน้า ${r.confidence}%` : 'เช็คเอง'})` : ' · รอเช็คชื่อ'}
        </div>
      </div>
      <div class="att-stu-acts">
        <button type="button" class="att-st-btn p ${st === 'present' ? 'on' : ''}" data-mark="${esc(s.code)}" data-st="present" title="มาเรียน">มา</button>
        <button type="button" class="att-st-btn l ${st === 'late' ? 'on' : ''}" data-mark="${esc(s.code)}" data-st="late" title="มาสาย">สาย</button>
        <button type="button" class="att-st-btn v ${st === 'leave' ? 'on' : ''}" data-mark="${esc(s.code)}" data-st="leave" title="ลา">ลา</button>
        <button type="button" class="att-st-btn a ${st === 'absent' ? 'on' : ''}" data-mark="${esc(s.code)}" data-st="absent" title="ขาดเรียน">ขาด</button>
        ${isAdmin ? `<button type="button" class="att-st-btn cam" data-enroll="${esc(s.code)}" title="เพิ่มตัวอย่างใบหน้าให้ ${esc(s.name)}">📸</button>` : ''}
      </div>
    </div>
  `;
}

function patchSingleRosterRow(code) {
  const listEl = el('#att-roster-list');
  if (!listEl) return;
  const row = listEl.querySelector(`.att-stu-row[data-stu-code="${CSS.escape(String(code))}"]`);
  if (!row) return;
  const r = getSessionRecordMap().get(String(code));
  const st = r?.status || '';
  row.className = `att-stu-row ${st ? `st-${st}` : ''}`;
  const sub = row.querySelector('[data-stu-sub]');
  if (sub) {
    sub.innerHTML = `รหัส ${esc(code)}${r ? ` · <b>${esc(r.time)}</b> (${r.method === 'face' ? `สแกนหน้า ${r.confidence}%` : 'เช็คเอง'})` : ' · รอเช็คชื่อ'}`;
  }
  row.querySelectorAll('[data-mark]').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.st === st);
  });
}

function renderRosterListOnly() {
  const listEl = el('#att-roster-list');
  if (!listEl) return;
  const isAdmin = isAdminUser();
  const room = prefs.room;
  const { roomStudents, recMap } = computeRoomStats();

  if (!rosterReady) {
    listEl.innerHTML = `<div class="empty-box" style="padding:28px;">กำลังโหลดรายชื่อนักเรียนห้อง ${esc(room)}…</div>`;
    return;
  }

  const q = (prefs.rosterSearch || '').trim().toLowerCase();
  const filtered = roomStudents.filter((s) => {
    const r = recMap.get(s.code);
    if (prefs.rosterFilter === 'checked' && !(r && (r.status === 'present' || r.status === 'late'))) return false;
    if (prefs.rosterFilter === 'unchecked' && r) return false;
    if (prefs.rosterFilter === 'issue' && !(r && (r.status === 'late' || r.status === 'leave' || r.status === 'absent'))) return false;
    if (!q) return true;
    return s.name.toLowerCase().includes(q)
      || String(s.code).includes(q)
      || String(s.no ?? '').includes(q);
  });

  if (filtered.length) {
    listEl.innerHTML = filtered.map((s) => buildRosterRowHtml(s, recMap.get(s.code), isAdmin)).join('');
    return;
  }

  const crossHits = q
    ? students.filter((s) => s.room !== room && (s.name.toLowerCase().includes(q) || String(s.code).includes(q))).slice(0, 8)
    : [];

  if (crossHits.length) {
    listEl.innerHTML = `
      <div class="att-cross-hint">ไม่พบในห้อง ${esc(room)} · แต่พบในห้องอื่นที่คุณครูสอน:</div>
      ${crossHits.map((s) => `
        <div class="att-stu-row">
          <img class="att-stu-av" src="${esc(avatarUrlOf(s))}" alt="" loading="lazy" />
          <div class="att-stu-meta">
            <div class="att-stu-name">${esc(s.name)}</div>
            <div class="att-stu-sub muted">ห้อง ${esc(s.room)} · เลขที่ ${s.no ?? '-'} · รหัส ${esc(s.code)}</div>
          </div>
          <button type="button" class="btn xs soft" data-jump-room="${esc(s.room)}">สลับไปห้อง ${esc(s.room)}</button>
        </div>
      `).join('')}
    `;
  } else {
    listEl.innerHTML = `<div class="empty-box" style="padding:24px;">ไม่พบนักเรียนตามตัวกรองนี้</div>`;
  }
}

function renderRosterSection() {
  const hostEl = el('#att-roster-panel');
  if (!hostEl) return;
  const st = computeRoomStats();

  hostEl.innerHTML = `
    <div class="att-kpi-strip">
      <div class="att-kpi ok"><small>มาเรียน</small><b class="num" data-kpi="present">${st.cntPresent}</b></div>
      <div class="att-kpi warn"><small>มาสาย</small><b class="num" data-kpi="late">${st.cntLate}</b></div>
      <div class="att-kpi info"><small>ลา</small><b class="num" data-kpi="leave">${st.cntLeave}</b></div>
      <div class="att-kpi mute"><small>ยังไม่เช็ค/ขาด</small><b class="num" data-kpi="absent">${st.unchecked + st.cntAbsent}</b></div>
    </div>

    <div class="att-prog-wrap">
      <div class="row-between sm">
        <b data-prog-title>${esc(st.course.short)} · ห้อง ${esc(prefs.room)} (${st.total} คน)</b>
        <span class="num muted" data-prog-pct>เข้าเรียน ${st.checkedTotal}/${st.total} คน (${st.pct}%)</span>
      </div>
      <div class="att-prog-bar"><div class="att-prog-fill" data-prog-fill style="transform:scaleX(${(st.pct / 100).toFixed(3)})"></div></div>
    </div>

    <div class="att-roster-tools">
      <input type="search" class="input" id="att-search" value="${esc(prefs.rosterSearch)}" placeholder="ค้นหาชื่อ เลขที่ หรือรหัสนักเรียน..." />
      <div class="att-filter-pills">
        ${[
          ['all', `ทั้งหมด (${st.total})`],
          ['unchecked', `ยังไม่เช็ค (${st.unchecked})`],
          ['checked', `เช็คแล้ว (${st.checkedTotal})`],
          ['issue', `สาย/ลา/ขาด (${st.cntLate + st.cntLeave + st.cntAbsent})`],
        ].map(([k, lbl]) => `
          <button type="button" class="att-fpill ${prefs.rosterFilter === k ? 'active' : ''}" data-rf="${k}">${lbl}</button>
        `).join('')}
      </div>
    </div>

    <div class="att-roster-list" id="att-roster-list"></div>
  `;

  // Persistent search input with 100ms debounce (never destroys input focus!)
  hostEl.querySelector('#att-search')?.addEventListener('input', (e) => {
    prefs.rosterSearch = e.target.value;
    clearTimeout(rosterSearchTimer);
    if (!prefs.rosterSearch) { renderRosterListOnly(); return; }
    rosterSearchTimer = setTimeout(renderRosterListOnly, 100);
  });

  hostEl.querySelectorAll('[data-rf]').forEach((b) => b.addEventListener('click', () => {
    prefs.rosterFilter = b.dataset.rf;
    savePrefs();
    hostEl.querySelectorAll('[data-rf]').forEach((x) => x.classList.toggle('active', x.dataset.rf === prefs.rosterFilter));
    renderRosterListOnly();
  }));

  // Single delegated click handler for all student rows (zero per-row listener overhead!)
  hostEl.querySelector('#att-roster-list')?.addEventListener('click', (e) => {
    const markBtn = e.target.closest('[data-mark]');
    if (markBtn) {
      const stu = byCode.get(markBtn.dataset.mark);
      if (!stu) return;
      const targetSt = markBtn.dataset.st;
      const curRec = getSessionRecordMap().get(stu.code);
      if (curRec && curRec.status === targetSt) {
        deleteStudentAttendance(stu.code);
        activeHost?.toast?.(`ล้างสถานะเช็คชื่อ ${stu.name} แล้ว`);
      } else {
        recordStudentAttendance(stu, { status: targetSt, method: 'manual', confidence: 0 });
        playBeep(targetSt === 'present' || targetSt === 'late', prefs.sound);
      }
      if (prefs.rosterFilter === 'all') {
        patchSingleRosterRow(stu.code);
        patchRosterSummary();
      } else {
        renderRosterListOnly();
        patchRosterSummary();
      }
      return;
    }

    const jumpBtn = e.target.closest('[data-jump-room]');
    if (jumpBtn) {
      const targetRoom = jumpBtn.dataset.jumpRoom;
      const matchCourse = ATTENDANCE_COURSES.find((c) => c.rooms.includes(targetRoom));
      if (matchCourse) {
        prefs.courseId = matchCourse.id;
        prefs.room = targetRoom;
        prefs.rosterSearch = '';
        savePrefs();
        renderShell();
      }
      return;
    }

    const enrollBtn = e.target.closest('[data-enroll]');
    if (enrollBtn) {
      const stu = byCode.get(enrollBtn.dataset.enroll);
      if (!stu) return;
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'image/*';
      inp.capture = 'user';
      inp.onchange = () => { if (inp.files?.[0]) enrollFaceForStudent(stu, inp.files[0]); };
      inp.click();
    }
  });

  renderRosterListOnly();
}

/* ───────────────────────── Teacher Student CRUD Management View ───────────────────────── */
function getNextSeatNoForRoom(room) {
  let maxNo = 0;
  for (let i = 0; i < students.length; i++) {
    if (students[i].room === room && Number.isFinite(students[i].no) && students[i].no > maxNo) {
      maxNo = students[i].no;
    }
  }
  return maxNo + 1;
}

function getManagedRoomsForCourse(courseKey) {
  if (courseKey === 'ALL') return ALL_TEACHER_ROOMS;
  const c = ATTENDANCE_COURSES.find((x) => x.id === courseKey);
  return c ? c.rooms : ALL_TEACHER_ROOMS;
}

function filterManagedStudents() {
  const allowedRooms = prefs.stuRoom !== 'ALL'
    ? new Set([prefs.stuRoom])
    : new Set(getManagedRoomsForCourse(prefs.stuCourse));
  const q = (prefs.stuSearch || '').trim().toLowerCase();

  return students
    .filter((s) => {
      if (!allowedRooms.has(s.room)) return false;
      const hasFace = Boolean((s.d && s.d.length) || s._nf > 0);
      if (prefs.stuFilter === 'withFace' && !hasFace) return false;
      if (prefs.stuFilter === 'noFace' && hasFace) return false;
      if (prefs.stuFilter === 'custom' && !s._isCustomStudent && !s._edited) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q)
        || String(s.code).includes(q)
        || String(s.room).toLowerCase().includes(q)
        || String(s.no ?? '').includes(q);
    })
    .sort((a, b) => {
      const rCmp = ALL_TEACHER_ROOMS.indexOf(a.room) - ALL_TEACHER_ROOMS.indexOf(b.room);
      if (rCmp !== 0) return rCmp;
      return (a.no ?? 999) - (b.no ?? 999) || String(a.code).localeCompare(String(b.code));
    });
}

function patchStudentsManagerStats() {
  const panel = el('#stu-mgr-root');
  if (!panel) return;
  const total = students.length;
  const withFace = students.filter((s) => (s.d && s.d.length) || s._nf > 0).length;
  const customCnt = students.filter((s) => s._isCustomStudent).length;
  const deletedCnt = getDeletedBaseStudents().length;

  const set = (sel, txt) => { const n = panel.querySelector(sel); if (n) n.textContent = String(txt); };
  set('[data-sm-total]', total);
  set('[data-sm-face]', withFace);
  set('[data-sm-noface]', Math.max(0, total - withFace));
  set('[data-sm-custom]', customCnt);

  const restoreBtn = panel.querySelector('#stu-btn-restore');
  if (restoreBtn) {
    restoreBtn.classList.toggle('hidden', deletedCnt === 0);
    restoreBtn.textContent = `กู้คืนที่ลบ (${deletedCnt})`;
  }
}

function renderStudentsListBody() {
  const listEl = el('#stu-mgr-list');
  const countEl = el('#stu-mgr-showing');
  if (!listEl) return;

  if (!rosterReady) {
    listEl.innerHTML = `<div class="empty-box" style="padding:32px;">กำลังเปิดฐานข้อมูลนักเรียน 13 ห้อง…</div>`;
    return;
  }

  const list = filterManagedStudents();
  const visible = list.slice(0, stuVisibleLimit);
  if (countEl) {
    countEl.textContent = `แสดง ${visible.length} จาก ${list.length} คน`;
  }

  if (!list.length) {
    listEl.innerHTML = `
      <div class="empty-box" style="padding:32px;">
        ไม่พบนักเรียนตามตัวกรองนี้ · กดปุ่ม <b>"+ เพิ่มนักเรียน"</b> เพื่อเพิ่มรายชื่อใหม่ได้ทันที
      </div>
    `;
    return;
  }

  const moreRemaining = list.length - visible.length;
  listEl.innerHTML = `
    ${visible.map((s) => {
      const hasFace = Boolean((s.d && s.d.length) || s._nf > 0);
      return `
        <div class="stu-row" data-stu-code="${esc(s.code)}">
          <span class="att-stu-no num">${s.no ?? '-'}</span>
          <img class="att-stu-av" src="${esc(avatarUrlOf(s))}" alt="" loading="lazy" decoding="async" />
          <div class="att-stu-meta">
            <div class="att-stu-name">
              <span>${esc(s.name)}</span>
              <span class="badge pri" style="font-size:10.5px;padding:1px 7px;">${esc(s.room)}</span>
              ${s._isCustomStudent ? '<span class="badge ok" style="font-size:10px;padding:1px 6px;">เพิ่มเอง</span>' : ''}
              ${!hasFace ? '<span class="badge warn" style="font-size:10px;padding:1px 6px;">ยังไม่มีรูปสแกน</span>' : ''}
            </div>
            <div class="att-stu-sub muted">
              รหัส ${esc(s.code)} · ${hasFace ? 'พร้อมสแกนหน้า AI' : 'รอเพิ่มรูปใบหน้า'}
            </div>
          </div>
          <div class="stu-row-acts">
            <button type="button" class="btn xs soft" data-sm-face="${esc(s.code)}" title="เพิ่มหรืออัปเดตรูปใบหน้าสำหรับสแกน">📸 รูปสแกน</button>
            <button type="button" class="btn xs" data-sm-edit="${esc(s.code)}" title="แก้ไขข้อมูลนักเรียน">แก้ไข</button>
            <button type="button" class="btn xs danger" data-sm-del="${esc(s.code)}" title="ลบนักเรียนออกจากระบบ">ลบ</button>
          </div>
        </div>
      `;
    }).join('')}
    ${moreRemaining > 0 ? `
      <div style="text-align:center;padding:8px 0 2px;">
        <button type="button" class="btn sm" id="stu-btn-more">แสดงเพิ่มอีก ${Math.min(100, moreRemaining)} คน (เหลืออีก ${moreRemaining} คน)</button>
      </div>
    ` : ''}
  `;
}

function openStudentFormModal(existing = null) {
  const isEdit = Boolean(existing);
  const defRoom = existing?.room
    || (prefs.stuRoom !== 'ALL' ? prefs.stuRoom : prefs.room)
    || 'ม.3/2';
  const defNo = existing ? (existing.no ?? '') : getNextSeatNoForRoom(defRoom);
  const defCode = existing?.code || '';

  activeHost?.openModal?.(
    isEdit ? `แก้ไขข้อมูลนักเรียน · ${existing.name}` : 'เพิ่มนักเรียนใหม่เข้าห้องเรียน',
    `
      <form id="stu-crud-form" class="stack-sm">
        <div class="stu-form-grid">
          <label class="field">
            <span>ห้องเรียน *</span>
            <select class="input" name="room" id="sf-room" required>
              ${ALL_TEACHER_ROOMS.map((rm) => `<option value="${esc(rm)}" ${rm === defRoom ? 'selected' : ''}>${esc(rm)}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span>เลขที่</span>
            <input type="number" min="1" max="99" class="input" name="no" id="sf-no" value="${esc(defNo)}" placeholder="เช่น 41" />
          </label>
        </div>

        <label class="field">
          <span>รหัสประจำตัวนักเรียน *</span>
          <input type="text" class="input" name="code" id="sf-code" value="${esc(defCode)}" ${isEdit ? 'readonly' : ''} placeholder="เช่น 15999 (ห้ามซ้ำ)" required />
        </label>

        <label class="field">
          <span>ชื่อ-นามสกุล *</span>
          <input type="text" class="input" name="name" id="sf-name" value="${esc(existing?.name || '')}" placeholder="เช่น เด็กชายสมชาย ใจดี" required />
        </label>

        <div class="field">
          <span>รูปใบหน้าสำหรับสแกน AI (ไม่บังคับ — อัปโหลดหรือถ่ายได้เลย)</span>
          <div class="stu-photo-picker">
            <img id="sf-preview" class="stu-form-av" src="${esc(existing ? avatarUrlOf(existing) : AVATAR_FALLBACK)}" alt="" />
            <div class="flex1">
              <input type="file" id="sf-file" accept="image/*" capture="user" class="input" />
              <div class="muted sm" style="margin-top:4px;">ใช้รูปหน้าตรงเห็นชัดเจน ระบบจะสกัดโครงหน้า 106 จุดให้อัตโนมัติทันที</div>
            </div>
          </div>
        </div>

        <div class="row-between" style="padding-top:6px;">
          <button type="button" class="btn ghost" id="sf-cancel">ยกเลิก</button>
          <button type="submit" class="btn primary" id="sf-submit">${isEdit ? 'บันทึกการแก้ไข' : '+ เพิ่มนักเรียนเข้าห้อง'}</button>
        </div>
      </form>
    `,
    (modalEl) => {
      const form = modalEl.querySelector('#stu-crud-form');
      const roomSel = modalEl.querySelector('#sf-room');
      const noInput = modalEl.querySelector('#sf-no');
      const fileInput = modalEl.querySelector('#sf-file');
      const previewImg = modalEl.querySelector('#sf-preview');
      let pendingFile = null;

      if (!isEdit) {
        roomSel?.addEventListener('change', () => {
          if (noInput) noInput.value = String(getNextSeatNoForRoom(roomSel.value));
        });
      }

      fileInput?.addEventListener('change', () => {
        const f = fileInput.files?.[0];
        pendingFile = f || null;
        if (f && previewImg) {
          const u = URL.createObjectURL(f);
          previewImg.src = u;
          previewImg.onload = () => URL.revokeObjectURL(u);
        }
      });

      modalEl.querySelector('#sf-cancel')?.addEventListener('click', () => activeHost?.closeModal?.());

      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = modalEl.querySelector('#sf-code')?.value.trim();
        const name = modalEl.querySelector('#sf-name')?.value.trim();
        const room = roomSel?.value || 'ม.3/2';
        const no = noInput?.value.trim();

        if (!code || !name) {
          activeHost?.toast?.('กรุณากรอกรหัสนักเรียนและชื่อ-นามสกุลให้ครบครับ', 'err');
          return;
        }
        if (!isEdit && byCode.has(code)) {
          activeHost?.toast?.(`รหัสนักเรียน ${code} มีอยู่ในระบบแล้ว กรุณาใช้รหัสอื่น`, 'err');
          return;
        }

        const submitBtn = modalEl.querySelector('#sf-submit');
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = pendingFile ? 'กำลังบันทึก & สกัดโครงหน้า AI…' : 'กำลังบันทึก…'; }

        const savedStu = saveStudentRecord({ code, no, name, room }, { isNew: !isEdit });
        if (pendingFile && savedStu) {
          await enrollFaceForStudent(savedStu, pendingFile, { silentToast: true });
        }
        activeHost?.closeModal?.();
        notifyDbViewUpdated();
        activeHost?.toast?.(
          isEdit
            ? `อัปเดตข้อมูล ${name} เรียบร้อย`
            : `เพิ่ม ${name} (ห้อง ${room}) เข้าระบบแล้ว${pendingFile ? ' พร้อมสแกนหน้าได้ทันที!' : ''}`,
          'ok',
        );
      });
    },
  );
}

function openDeletedStudentsModal() {
  const deleted = getDeletedBaseStudents();
  activeHost?.openModal?.(
    `นักเรียนที่ถูกลบออกจากรายชื่อ (${deleted.length} คน)`,
    deleted.length ? `
      <div class="stack-sm">
        ${deleted.map((s) => `
          <div class="st-row">
            <img class="att-stu-av" src="${esc(avatarUrlOf(s))}" alt="" />
            <div class="flex1">
              <b>${esc(s.name)}</b>
              <div class="muted sm">ห้อง ${esc(s.room)} · เลขที่ ${s.no ?? '-'} · รหัส ${esc(s.code)}</div>
            </div>
            <button type="button" class="btn xs primary" data-restore-stu="${esc(s.code)}">กู้คืน</button>
          </div>
        `).join('')}
      </div>
    ` : '<div class="empty-box">ไม่มีนักเรียนที่ถูกลบ</div>',
    (modalEl) => {
      modalEl.querySelectorAll('[data-restore-stu]').forEach((btn) => btn.addEventListener('click', () => {
        const code = btn.dataset.restoreStu;
        restoreDeletedStudent(code);
        activeHost?.toast?.('กู้คืนรายชื่อนักเรียนกลับเข้าห้องเรียบร้อย', 'ok');
        notifyDbViewUpdated();
        const remaining = getDeletedBaseStudents();
        if (!remaining.length) activeHost?.closeModal?.();
        else openDeletedStudentsModal();
      }));
    },
  );
}

function renderTeacherModeTabsHtml(activeTab) {
  return `
    <div class="att-mode-bar" role="tablist" aria-label="สลับมุมมองระบบเช็คชื่อ">
      <button type="button" class="att-mode-tab ${activeTab === 'roster' ? 'active' : ''}" data-tview="roster">เช็คชื่อ + รายชื่อ</button>
      <button type="button" class="att-mode-tab ${activeTab === 'kiosk' ? 'active' : ''}" data-tview="kiosk">สแกนเปล่า (จอนักเรียน)</button>
      <button type="button" class="att-mode-tab ${activeTab === 'students' ? 'active' : ''}" data-tview="students">จัดการนักเรียน (เพิ่ม/ลบ)</button>
    </div>
  `;
}

function bindTeacherModeTabs() {
  activeRoot?.querySelectorAll('[data-tview]').forEach((b) => b.addEventListener('click', () => {
    const next = b.dataset.tview;
    if (currentMountMode === 'students' && next !== 'students') {
      prefs.teacherView = next;
      savePrefs();
      window.location.hash = '#attendance';
      return;
    }
    prefs.teacherView = next;
    savePrefs();
    renderShell();
    if (next === 'students') {
      stopCamera(false);
      ensureDbLoaded({ needVectors: false, needAvatars: true });
    } else {
      ensureDbLoaded({ needVectors: true, needAvatars: true });
      preloadModels().catch(() => {});
      if (!cameraReady) startCamera();
    }
  }));
}

function renderStudentsManagerShell() {
  if (!activeRoot) return;
  const rooms = getManagedRoomsForCourse(prefs.stuCourse);
  if (prefs.stuRoom !== 'ALL' && !rooms.includes(prefs.stuRoom)) {
    prefs.stuRoom = 'ALL';
  }
  const deletedCnt = getDeletedBaseStudents().length;

  activeRoot.innerHTML = `
    <section class="att-page" id="stu-mgr-root">
      ${!embeddedStudentsMode ? `
        <div class="att-header card">
          <div class="att-head-top">
            <div>
              <div class="row-wrap" style="gap:8px;margin-bottom:4px;">
                <span class="badge pri">จัดการรายชื่อนักเรียน 13 ห้อง</span>
                <span class="badge ok">ซิงก์สแกนหน้าอัตโนมัติ</span>
              </div>
              <h1 class="att-h1">จัดการรายชื่อนักเรียน</h1>
              <p class="muted sm">เพิ่มนักเรียนใหม่ แก้ไขข้อมูล เพิ่มรูปสแกนโครงหน้า หรือลบนักเรียนที่ย้ายออกได้ด้วยตัวเองทันที</p>
            </div>
            <div class="att-head-actions">
              <button type="button" class="btn sm ghost ${deletedCnt ? '' : 'hidden'}" id="stu-btn-restore">กู้คืนที่ลบ (${deletedCnt})</button>
              <button type="button" class="btn sm primary" id="stu-btn-add">+ เพิ่มนักเรียนใหม่</button>
            </div>
          </div>
          ${currentMountMode === 'attendance' ? renderTeacherModeTabsHtml('students') : `
            <div class="att-mode-bar">
              <a href="#attendance" class="att-mode-tab">← ไปหน้าสแกนเช็คชื่อ</a>
              <span class="att-mode-tab active">จัดการนักเรียน (เพิ่ม/ลบ)</span>
            </div>
          `}
        </div>
      ` : `
        <div class="row-between" style="margin-bottom:2px;">
          <div>
            <h2 style="font-size:18px;font-weight:800;">รายชื่อนักเรียน 13 ห้อง (เพิ่ม / แก้ไข / ลบ / สแกนหน้า)</h2>
            <p class="muted sm">เปลี่ยนแปลงที่นี่มีผลกับหน้าสแกนหน้าเช็คชื่อทันที และซิงก์ขึ้น Google Sheets อัตโนมัติ</p>
          </div>
          <div class="row-wrap" style="gap:8px;">
            <button type="button" class="btn sm ghost ${deletedCnt ? '' : 'hidden'}" id="stu-btn-restore">กู้คืนที่ลบ (${deletedCnt})</button>
            <button type="button" class="btn sm primary" id="stu-btn-add">+ เพิ่มนักเรียนใหม่</button>
          </div>
        </div>
      `}

      <div class="att-db-loader hidden" id="att-db-loader">
        <div class="row-between sm">
          <b data-ld-title>กำลังเปิดรายชื่อนักเรียน…</b>
          <span class="num" data-ld-pct>0%</span>
        </div>
        <div class="muted sm" data-ld-sub>โหลดครั้งเดียว เก็บในเครื่องถาวร</div>
        <div class="att-ld-track"><div class="att-ld-fill" data-ld-fill></div></div>
      </div>

      <div class="att-kpi-strip stu-kpi-strip">
        <div class="att-kpi info"><small>นักเรียนทั้งหมด</small><b class="num" data-sm-total>${students.length}</b></div>
        <div class="att-kpi ok"><small>พร้อมสแกนหน้า AI</small><b class="num" data-sm-face>0</b></div>
        <div class="att-kpi warn"><small>ยังไม่มีรูปหน้า</small><b class="num" data-sm-noface>0</b></div>
        <div class="att-kpi mute"><small>เพิ่มเองใหม่</small><b class="num" data-sm-custom>0</b></div>
      </div>

      <div class="card stu-mgr-card">
        <div class="att-picker-block" style="border-top:0;padding-top:0;">
          <div class="att-picker-row">
            <span class="att-picker-lbl">กลุ่มวิชา</span>
            <div class="att-course-pills">
              <button type="button" class="att-cpill ${prefs.stuCourse === 'ALL' ? 'active' : ''}" data-sm-course="ALL">
                <i class="att-cdot" style="--c-acc:#4483a3"></i>
                <span>ทั้งหมด</span>
                <small>13 ห้อง</small>
              </button>
              ${ATTENDANCE_COURSES.map((c) => `
                <button type="button" class="att-cpill ${prefs.stuCourse === c.id ? 'active' : ''}" data-sm-course="${esc(c.id)}" style="--c-acc:${c.accent}">
                  <i class="att-cdot"></i>
                  <span>${esc(c.short)}</span>
                  <small>${c.rooms.length} ห้อง</small>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="att-picker-row">
            <span class="att-picker-lbl">ห้องเรียน</span>
            <div class="att-room-pills">
              <button type="button" class="att-rpill ${prefs.stuRoom === 'ALL' ? 'active' : ''}" data-sm-room="ALL">ทุกห้อง</button>
              ${rooms.map((rm) => `
                <button type="button" class="att-rpill ${prefs.stuRoom === rm ? 'active' : ''}" data-sm-room="${esc(rm)}">${esc(rm)}</button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="stu-mgr-toolbar">
          <input type="search" class="input flex1" id="stu-mgr-search" value="${esc(prefs.stuSearch)}" placeholder="ค้นหาชื่อ-นามสกุล เลขที่ รหัสนักเรียน หรือห้อง..." />
          <div class="att-filter-pills">
            ${[
              ['all', 'ทั้งหมด'],
              ['withFace', 'มีรูปสแกน'],
              ['noFace', 'ยังไม่มีรูป'],
              ['custom', 'เพิ่ม/แก้ไขเอง'],
            ].map(([k, lbl]) => `
              <button type="button" class="att-fpill ${prefs.stuFilter === k ? 'active' : ''}" data-sm-filter="${k}">${lbl}</button>
            `).join('')}
          </div>
          <span class="muted sm num" id="stu-mgr-showing"></span>
        </div>

        <div class="stu-mgr-list" id="stu-mgr-list"></div>
      </div>
    </section>
  `;

  bindTeacherModeTabs();

  el('#stu-btn-add')?.addEventListener('click', () => openStudentFormModal(null));
  el('#stu-btn-restore')?.addEventListener('click', openDeletedStudentsModal);

  activeRoot.querySelectorAll('[data-sm-course]').forEach((b) => b.addEventListener('click', () => {
    prefs.stuCourse = b.dataset.smCourse;
    prefs.stuRoom = 'ALL';
    stuVisibleLimit = 80;
    savePrefs();
    renderStudentsManagerShell();
  }));

  activeRoot.querySelectorAll('[data-sm-room]').forEach((b) => b.addEventListener('click', () => {
    prefs.stuRoom = b.dataset.smRoom;
    stuVisibleLimit = 80;
    savePrefs();
    activeRoot.querySelectorAll('[data-sm-room]').forEach((x) => x.classList.toggle('active', x.dataset.smRoom === prefs.stuRoom));
    renderStudentsListBody();
  }));

  activeRoot.querySelectorAll('[data-sm-filter]').forEach((b) => b.addEventListener('click', () => {
    prefs.stuFilter = b.dataset.smFilter;
    stuVisibleLimit = 80;
    savePrefs();
    activeRoot.querySelectorAll('[data-sm-filter]').forEach((x) => x.classList.toggle('active', x.dataset.smFilter === prefs.stuFilter));
    renderStudentsListBody();
  }));

  el('#stu-mgr-search')?.addEventListener('input', (e) => {
    prefs.stuSearch = e.target.value;
    stuVisibleLimit = 80;
    clearTimeout(stuSearchTimer);
    if (!prefs.stuSearch) { renderStudentsListBody(); return; }
    stuSearchTimer = setTimeout(renderStudentsListBody, 110);
  });

  // Single delegated click handler for Edit / Face / Delete / Show More
  el('#stu-mgr-list')?.addEventListener('click', (e) => {
    if (e.target.closest('#stu-btn-more')) {
      stuVisibleLimit += 100;
      renderStudentsListBody();
      return;
    }
    const editBtn = e.target.closest('[data-sm-edit]');
    if (editBtn) {
      const stu = byCode.get(editBtn.dataset.smEdit);
      if (stu) openStudentFormModal(stu);
      return;
    }
    const faceBtn = e.target.closest('[data-sm-face]');
    if (faceBtn) {
      const stu = byCode.get(faceBtn.dataset.smFace);
      if (!stu) return;
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'image/*';
      inp.capture = 'user';
      inp.onchange = () => { if (inp.files?.[0]) enrollFaceForStudent(stu, inp.files[0]); };
      inp.click();
      return;
    }
    const delBtn = e.target.closest('[data-sm-del]');
    if (delBtn) {
      const stu = byCode.get(delBtn.dataset.smDel);
      if (!stu) return;
      if (!window.confirm(`ยืนยันลบ "${stu.name}" (ห้อง ${stu.room}) ออกจากรายชื่อและระบบสแกนหน้าหรือไม่?`)) return;
      deleteStudentRecord(stu.code);
      patchStudentsManagerStats();
      renderStudentsListBody();
      activeHost?.toast?.(`ลบ ${stu.name} ออกจากรายชื่อแล้ว`, 'ok');
    }
  });

  patchStudentsManagerStats();
  renderStudentsListBody();
}

/* ───────────────────────── Pure Student Scan Kiosk Shell ───────────────────────── */
function renderPureKioskShell() {
  if (!activeRoot) return;
  ensureValidRoom();
  const course = getSelectedCourse();
  const adminPreview = isAdminUser();

  activeRoot.innerHTML = `
    <section class="att-kiosk-page">
      <div class="att-kiosk-card-wrap card">
        <div class="att-kiosk-head">
          <div>
            <h1 class="att-kiosk-title">สแกนหน้าเช็คชื่อ</h1>
            <p class="muted sm">${esc(course.title)} · ห้อง ${esc(prefs.room)}</p>
          </div>
          ${adminPreview ? `<button type="button" class="btn xs soft" id="att-kiosk-exit">← กลับโหมดครู</button>` : ''}
        </div>

        <div class="att-kiosk-pickers">
          <div class="att-course-pills">
            ${ATTENDANCE_COURSES.map((c) => `
              <button type="button" class="att-cpill att-cpill-compact ${c.id === prefs.courseId ? 'active' : ''}" data-att-course="${esc(c.id)}" style="--c-acc:${c.accent}">
                <i class="att-cdot"></i>
                <span>${esc(c.short)}</span>
              </button>
            `).join('')}
          </div>
          <div class="att-room-pills">
            ${course.rooms.map((rm) => `
              <button type="button" class="att-rpill ${rm === prefs.room ? 'active' : ''}" data-att-room="${esc(rm)}">${esc(rm)}</button>
            `).join('')}
          </div>
        </div>

        <div class="att-db-loader hidden" id="att-db-loader">
          <div class="row-between sm">
            <b data-ld-title>กำลังเตรียมระบบสแกนหน้า…</b>
            <span class="num" data-ld-pct>0%</span>
          </div>
          <div class="muted sm" data-ld-sub>โหลดครั้งเดียว เก็บในเครื่องถาวร</div>
          <div class="att-ld-track"><div class="att-ld-fill" data-ld-fill></div></div>
        </div>

        <div class="att-cam-topbar">
          <div class="att-status-pill" id="att-cam-status">
            <i class="att-sdot"></i>
            <span>กำลังเตรียมกล้องและโมเดล AI…</span>
          </div>
          <button type="button" class="btn xs ghost" id="att-btn-sound">${prefs.sound ? '🔊' : '🔇'}</button>
        </div>

        <div class="att-cam-stage ${prefs.mirror && prefs.facing === 'user' ? 'mirror' : ''}" id="att-cam">
          <video id="att-video" autoplay playsinline muted></video>
          <canvas id="att-overlay"></canvas>
          <div class="att-face-pill hidden" id="att-face-pill"></div>
          <div class="att-cam-guide" aria-hidden="true"></div>
        </div>

        <div class="att-cam-controls att-kiosk-controls">
          <button type="button" class="btn sm primary" id="att-btn-cam">${cameraReady ? 'ปิดกล้อง' : 'เปิดกล้องสแกน'}</button>
          <button type="button" class="btn sm" id="att-btn-snap">สแกนทันที</button>
          <button type="button" class="btn sm" id="att-btn-flip">สลับกล้อง</button>
          <button type="button" class="btn sm" id="att-btn-upload">อัปโหลดรูป</button>
          <input type="file" id="att-file-scan" accept="image/*" hidden />
        </div>

        <div id="att-match-slot"></div>
      </div>

      ${!adminPreview ? `
        <div class="att-kiosk-foot">
          <button type="button" class="att-teacher-link" id="att-open-teacher-login">
            สำหรับคุณครู: เข้าสู่ระบบเพื่อดูรายชื่อและจัดการนักเรียน
          </button>
        </div>
      ` : ''}
    </section>
  `;

  el('#att-kiosk-exit')?.addEventListener('click', () => {
    prefs.teacherView = 'roster';
    savePrefs();
    renderShell();
  });
  el('#att-open-teacher-login')?.addEventListener('click', () => activeHost?.openLogin?.());

  bindSharedCameraAndPickerControls();
  renderMatchCard();
  reattachLiveVideoIfActive();
}

/* ───────────────────────── Teacher Full Split Attendance Shell ───────────────────────── */
function openHistorySummaryModal() {
  const logs = getAttendanceLogs();
  const groups = new Map();
  for (const r of logs) {
    const key = `${r.date}|${r.course_id}|${r.room}`;
    if (!groups.has(key)) {
      groups.set(key, { date: r.date, course_id: r.course_id, course_title: r.course_title, room: r.room, present: 0, late: 0, leave: 0, absent: 0 });
    }
    const g = groups.get(key);
    if (r.status === 'present') g.present++;
    else if (r.status === 'late') g.late++;
    else if (r.status === 'leave') g.leave++;
    else if (r.status === 'absent') g.absent++;
  }
  const rows = [...groups.values()].sort((a, b) => b.date.localeCompare(a.date) || a.room.localeCompare(b.room));
  activeHost?.openModal?.(`ประวัติการเช็คชื่อทั้งหมด (${rows.length} คาบ)`, rows.length ? `
    <div class="stack-sm">
      ${rows.map((g) => `
        <div class="st-row clickable" data-att-open="${esc(g.date)}|${esc(g.course_id)}|${esc(g.room)}" role="button" tabindex="0">
          <div class="flex1">
            <b>${esc(thaiDateLabel(g.date))} · ${esc(g.course_title)} ห้อง ${esc(g.room)}</b>
            <div class="muted sm">มาเรียน ${g.present} · มาสาย ${g.late} · ลา ${g.leave} · ขาด ${g.absent}</div>
          </div>
          <span class="badge pri">เปิดดู</span>
        </div>
      `).join('')}
    </div>
  ` : '<div class="empty-box">ยังไม่มีประวัติการเช็คชื่อที่บันทึกไว้</div>', (m) => {
    m.querySelectorAll('[data-att-open]').forEach((row) => row.addEventListener('click', () => {
      const [d, cid, rm] = row.dataset.attOpen.split('|');
      prefs.date = d; prefs.courseId = cid; prefs.room = rm;
      savePrefs();
      activeHost?.closeModal?.();
      renderShell();
    }));
  });
}

function bindSharedCameraAndPickerControls() {
  activeRoot.querySelectorAll('[data-att-course]').forEach((btn) => btn.addEventListener('click', () => {
    prefs.courseId = btn.dataset.attCourse;
    ensureValidRoom();
    prefs.rosterSearch = '';
    lockedStudent = null;
    savePrefs();
    renderShell();
  }));
  activeRoot.querySelectorAll('[data-att-room]').forEach((btn) => btn.addEventListener('click', () => {
    prefs.room = btn.dataset.attRoom;
    prefs.rosterSearch = '';
    lockedStudent = null;
    savePrefs();
    renderShell();
  }));
  el('#att-btn-cam')?.addEventListener('click', () => {
    if (cameraReady) stopCamera(true);
    else startCamera();
  });
  el('#att-btn-snap')?.addEventListener('click', snapNow);
  el('#att-btn-flip')?.addEventListener('click', () => {
    prefs.facing = prefs.facing === 'user' ? 'environment' : 'user';
    savePrefs();
    if (cameraReady) startCamera();
    else activeHost?.toast?.(prefs.facing === 'user' ? 'ตั้งเป็นกล้องหน้าแล้ว' : 'ตั้งเป็นกล้องหลังแล้ว');
  });
  el('#att-btn-upload')?.addEventListener('click', () => el('#att-file-scan')?.click());
  el('#att-file-scan')?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) scanPhotoFile(f);
  });
  el('#att-btn-sound')?.addEventListener('click', () => {
    prefs.sound = !prefs.sound;
    savePrefs();
    const b = el('#att-btn-sound');
    if (b) b.textContent = isStudentKioskView() ? (prefs.sound ? '🔊' : '🔇') : (prefs.sound ? '🔊 เสียงเปิด' : '🔇 ปิดเสียง');
  });
}

function reattachLiveVideoIfActive() {
  if (stream && cameraReady) {
    const v = el('#att-video');
    if (v) { v.srcObject = stream; v.play().catch(() => {}); }
    el('#att-cam')?.classList.add('live');
    setCamStatus(modelsReady && dbReady ? 'พร้อมสแกนโครงหน้าอัตโนมัติ' : 'กล้องเปิดแล้ว · กำลังโหลด AI…', 'live');
  }
}

function renderTeacherRosterShell() {
  if (!activeRoot) return;
  ensureValidRoom();
  const course = getSelectedCourse();

  activeRoot.innerHTML = `
    <section class="att-page">
      <div class="att-header card">
        <div class="att-head-top">
          <div>
            <div class="row-wrap" style="gap:8px;margin-bottom:4px;">
              <span class="badge pri">InsightFace 106 จุด + ArcFace 512 มิติ</span>
              <span class="badge ok">13 ห้องเรียน · ${students.length || getActiveStudentCountEstimate()} คน</span>
            </div>
            <h1 class="att-h1">สแกนหน้าเช็คชื่อเข้าเรียน</h1>
            <p class="muted sm">โหมดคุณครู · เลือกรายวิชาและห้องเรียนเพื่อสแกนหรือเช็คชื่อได้ทันที</p>
          </div>
          <div class="att-head-actions">
            <label class="att-date-box">
              <span class="muted sm">วันที่</span>
              <input type="date" id="att-date" class="input" value="${esc(prefs.date)}" />
            </label>
            <button type="button" class="btn sm" id="att-btn-history">ประวัติเช็คชื่อ</button>
            <button type="button" class="btn sm primary" id="att-btn-export">ส่งออก Excel (CSV)</button>
          </div>
        </div>

        ${renderTeacherModeTabsHtml('roster')}

        <div class="att-picker-block">
          <div class="att-picker-row">
            <span class="att-picker-lbl">รายวิชา</span>
            <div class="att-course-pills">
              ${ATTENDANCE_COURSES.map((c) => `
                <button type="button" class="att-cpill ${c.id === prefs.courseId ? 'active' : ''}" data-att-course="${esc(c.id)}" style="--c-acc:${c.accent}">
                  <i class="att-cdot"></i>
                  <span>${esc(c.title)}</span>
                  <small>${c.rooms.length} ห้อง</small>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="att-picker-row">
            <span class="att-picker-lbl">ห้องเรียน</span>
            <div class="att-room-pills">
              ${course.rooms.map((rm) => `
                <button type="button" class="att-rpill ${rm === prefs.room ? 'active' : ''}" data-att-room="${esc(rm)}">${esc(rm)}</button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="att-db-loader hidden" id="att-db-loader">
        <div class="row-between sm">
          <b data-ld-title>กำลังเตรียมระบบสแกนหน้า…</b>
          <span class="num" data-ld-pct>0%</span>
        </div>
        <div class="muted sm" data-ld-sub>โหลดครั้งเดียว เก็บในเครื่องถาวร</div>
        <div class="att-ld-track"><div class="att-ld-fill" data-ld-fill></div></div>
      </div>

      <div class="att-workspace">
        <div class="att-cam-col card">
          <div class="att-cam-topbar">
            <div class="att-status-pill" id="att-cam-status">
              <i class="att-sdot"></i>
              <span>กำลังเตรียมกล้องและโมเดล AI…</span>
            </div>
            <div class="att-mode-toggles">
              <button type="button" class="att-mini-tog ${prefs.defaultStatus === 'present' ? 'on' : ''}" id="att-tog-status" title="สลับสถานะเช็คชื่อเริ่มต้น (มาเรียน / มาสาย)">
                ${prefs.defaultStatus === 'present' ? 'สถานะ: มาเรียน' : 'สถานะ: มาสาย'}
              </button>
              <button type="button" class="att-mini-tog ${prefs.autoRecord ? 'on' : ''}" id="att-tog-auto" title="โหมดสแกนต่อเนื่องอัตโนมัติ vs ยืนยันทีละคน">
                ${prefs.autoRecord ? '⚡ เช็คอัตโนมัติ' : '✋ ยืนยันทีละคน'}
              </button>
            </div>
          </div>

          <div class="att-cam-stage ${prefs.mirror && prefs.facing === 'user' ? 'mirror' : ''}" id="att-cam">
            <video id="att-video" autoplay playsinline muted></video>
            <canvas id="att-overlay"></canvas>
            <div class="att-face-pill hidden" id="att-face-pill"></div>
            <div class="att-cam-guide" aria-hidden="true"></div>
          </div>

          <div class="att-cam-controls">
            <button type="button" class="btn sm primary" id="att-btn-cam">${cameraReady ? 'ปิดกล้อง' : 'เปิดกล้องสแกน'}</button>
            <button type="button" class="btn sm" id="att-btn-snap">สแกนทันที</button>
            <button type="button" class="btn sm" id="att-btn-flip">สลับกล้อง</button>
            <button type="button" class="btn sm" id="att-btn-upload">อัปโหลดรูป</button>
            <button type="button" class="btn sm ghost" id="att-btn-sound">${prefs.sound ? '🔊 เสียงเปิด' : '🔇 ปิดเสียง'}</button>
            <input type="file" id="att-file-scan" accept="image/*" hidden />
          </div>

          <div id="att-match-slot"></div>
        </div>

        <div class="att-roster-col card" id="att-roster-panel"></div>
      </div>
    </section>
  `;

  bindTeacherModeTabs();
  el('#att-date')?.addEventListener('change', (e) => {
    prefs.date = e.target.value || todayIso();
    savePrefs();
    renderRosterListOnly();
    patchRosterSummary();
    renderMatchCard();
  });
  el('#att-btn-history')?.addEventListener('click', openHistorySummaryModal);
  el('#att-btn-export')?.addEventListener('click', exportCurrentRoomCsv);

  el('#att-tog-status')?.addEventListener('click', () => {
    prefs.defaultStatus = prefs.defaultStatus === 'present' ? 'late' : 'present';
    savePrefs();
    const b = el('#att-tog-status');
    if (b) {
      b.classList.toggle('on', prefs.defaultStatus === 'present');
      b.textContent = prefs.defaultStatus === 'present' ? 'สถานะ: มาเรียน' : 'สถานะ: มาสาย';
    }
  });
  el('#att-tog-auto')?.addEventListener('click', () => {
    prefs.autoRecord = !prefs.autoRecord;
    savePrefs();
    const b = el('#att-tog-auto');
    if (b) {
      b.classList.toggle('on', prefs.autoRecord);
      b.textContent = prefs.autoRecord ? '⚡ เช็คอัตโนมัติ' : '✋ ยืนยันทีละคน';
    }
  });

  bindSharedCameraAndPickerControls();
  renderMatchCard();
  renderRosterSection();
  reattachLiveVideoIfActive();
}

function renderShell() {
  if (!activeRoot) return;
  if (isStudentsManagerView()) {
    renderStudentsManagerShell();
  } else if (isStudentKioskView()) {
    renderPureKioskShell();
  } else {
    renderTeacherRosterShell();
  }
}

export async function mountAttendanceView(root, host, initialCourseId = '', initialRoom = '') {
  activeRoot = root;
  activeHost = host;
  currentMountMode = 'attendance';
  embeddedStudentsMode = false;
  mounted = true;
  if (initialCourseId && ATTENDANCE_COURSES.some((c) => c.id === initialCourseId)) {
    prefs.courseId = initialCourseId;
    ensureValidRoom();
    savePrefs();
  }
  if (initialRoom && ALL_TEACHER_ROOMS.includes(initialRoom)) {
    const matchCourse = ATTENDANCE_COURSES.find((c) => c.rooms.includes(initialRoom));
    if (matchCourse) prefs.courseId = matchCourse.id;
    prefs.room = initialRoom;
    savePrefs();
  }
  document.removeEventListener('visibilitychange', onDocVisibilityChange);
  document.addEventListener('visibilitychange', onDocVisibilityChange);

  renderShell();

  if (isStudentsManagerView()) {
    stopCamera(false);
    ensureDbLoaded({ needVectors: false, needAvatars: true });
    return;
  }

  // Parallel DB + AI preload + camera startup
  ensureDbLoaded({ needVectors: true, needAvatars: true });
  preloadModels((stage) => {
    if (!mounted || isStudentsManagerView()) return;
    if (stage === 'detector' && cameraReady) {
      setCamStatus(dbReady && modelsReady ? 'พร้อมสแกนโครงหน้าอัตโนมัติ' : 'ตรวจโครงหน้าแล้ว · กำลังเปิด ArcFace…', 'live');
      scheduleScan(110);
    } else if (stage === 'ready' && cameraReady) {
      setCamStatus(dbReady ? 'พร้อมสแกนโครงหน้าอัตโนมัติ' : 'โมเดล AI พร้อมแล้ว · กำลังเตรียมรายชื่อ…', 'live');
      scheduleScan(110);
    }
  }).catch((err) => {
    console.warn('Attendance model preload warning:', err);
    if (mounted && !isStudentsManagerView()) {
      setCamStatus('โหลดโมเดล AI ไม่สำเร็จ · กดรีเฟรชเพื่อลองใหม่', 'warn');
    }
  });

  if (!cameraReady) startCamera();
}

export async function mountStudentsView(root, host, { embedded = false } = {}) {
  stopCamera(false);
  activeRoot = root;
  activeHost = host;
  currentMountMode = 'students';
  embeddedStudentsMode = Boolean(embedded);
  mounted = true;
  renderStudentsManagerShell();
  // Fast-path: load ONLY roster + avatars (skips 1MB vectors & 24MB ONNX until a face photo is uploaded!)
  ensureDbLoaded({ needVectors: false, needAvatars: true });
}

export function unmountAttendanceView() {
  mounted = false;
  clearTimeout(rosterSearchTimer);
  clearTimeout(stuSearchTimer);
  document.removeEventListener('visibilitychange', onDocVisibilityChange);
  stopCamera(false);
  activeRoot = null;
}
