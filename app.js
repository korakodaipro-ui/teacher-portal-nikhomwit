import { qrcode } from './lib/qrcode.mjs';

/* ═══════════════════════════════════════════════════════════════════════
   Teacher Portal — Calm Soft Mist-Blue × Sage UI
   Features: Banner Image Upload + Full-Image Mode + Reorder, Course Covers,
   Lesson Images + Embedded Slides (Google Slides/Canva/YouTube/PDF) + Pinning,
   Teacher Quick-Add Shortcuts, and 2-Way Google Apps Script Sync
   ═══════════════════════════════════════════════════════════════════════ */

const STORAGE_KEY = 'tp_portal_state_v8';
const PREV_STORAGE_KEY = 'tp_portal_state_v7';
const GAS_URL_KEY = 'tp_gas_url_v1';
const SESSION_KEY = 'tp_session_v1';
const UI_PREFS_KEY = 'tp_ui_prefs_v1';

// หากคุณครู Deploy Google Apps Script แล้ว สามารถนำ Web App URL (/exec) มาวางตรงนี้เพื่อให้ทุกเครื่องซิงก์อัตโนมัติถาวร
const DEFAULT_GAS_URL = '';

const BG_THEMES = [
  { id: 'mist', label: 'ฟ้า-เขียวละมุน (Mist Sky & Sage · แนะนำ)' },
  { id: 'sky', label: 'ฟ้าหม่นสบายตา (Soft Nordic Sky)' },
  { id: 'mint', label: 'เขียวเซจละมุน (Soft Eucalyptus)' },
  { id: 'pastel', label: 'ฟ้า-เขียวพาสเทลอ่อน (พื้นสว่าง)' },
  { id: 'indigo', label: 'น้ำเงินหม่น-เซจ (Calm Slate Blue)' },
  { id: 'amber', label: 'ฟ้าเซจ-ทองอ่อน (Warm Sage)' },
];

const PALETTES = [
  { id: 'mist', label: 'ฟ้า-เขียวละมุน (แนะนำ)', color: 'linear-gradient(135deg,#4a89a8,#4e9199,#579b86)' },
  { id: 'sky', label: 'ฟ้าหม่นพาสเทล', color: 'linear-gradient(135deg,#6fa3c7,#4b82ad)' },
  { id: 'mint', label: 'เขียวเซจสบายตา', color: 'linear-gradient(135deg,#6ead98,#4c8f7b)' },
];

const THAI_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const SCHEDULE_CATS = ['ส่งงาน', 'สอบเก็บคะแนน', 'สอบกลางภาค', 'สอบปลายภาค', 'กิจกรรม'];

const KINETIC_HERO_PRESETS = {
  civic: {
    theme: 'civic',
    layout: 'right',
    ghost: 'CIVIC',
    bg: 'assets/banners/reel-civic-1.jpg?v=2',
    portrait: 'assets/banners/cutout-civic.webp?v=1',
    eyebrow: '01 · ห้องเรียนสังคมศึกษา',
    motto: 'พลเมืองยุคใหม่ ใส่ใจประชาธิปไตย',
    tricolor: true,
    subtitle: 'เรียนรู้สิทธิ เสรีภาพ วิถีประชาธิปไตย ความปรองดองสมานฉันท์ และวินัยในตนเอง',
    courseId: 'cs_civic',
    reels: [
      'assets/banners/reel-civic-1.jpg?v=2',
      'assets/banners/bg-civic.jpg?v=2',
      'assets/banners/reel-civic-2.jpg?v=2',
      'assets/banners/reel-civic-6.jpg?v=2',
      'assets/banners/reel-civic-4.jpg?v=2',
      'assets/banners/reel-civic-7.jpg?v=2',
      'assets/banners/reel-civic-3.jpg?v=2',
      'assets/banners/reel-civic-5.jpg?v=2',
    ],
    topics: [
      { id: 'ls_democracy', label: 'ประชาธิปไตย', img: 'assets/banners/thumb-democracy.webp?v=1' },
      { id: 'ls_harmony', label: 'ความสมานฉันท์', img: 'assets/banners/thumb-harmony.webp?v=1' },
      { id: 'ls_discipline', label: 'วินัยในตนเอง', img: 'assets/banners/thumb-discipline.webp?v=1' },
    ],
  },
  social: {
    theme: 'social',
    layout: 'center',
    ghost: 'SOCIAL',
    bg: 'assets/banners/bg-social.jpg?v=2',
    portrait: 'assets/banners/cutout-social.webp?v=1',
    eyebrow: '02 · ห้องเรียนสังคมศึกษา',
    motto: 'เข้าใจโลก เศรษฐกิจ และสิ่งแวดล้อม',
    tricolor: false,
    subtitle: 'เข้าใจระบบเศรษฐกิจ การจัดการทรัพยากร ภูมิศาสตร์ และสิ่งแวดล้อมของไทยและโลก',
    courseId: 'cs_social',
    reels: [
      'assets/banners/bg-social.jpg?v=2',
      'assets/banners/reel-social-1.jpg?v=2',
      'assets/banners/reel-social-6.jpg?v=2',
      'assets/banners/reel-social-4.jpg?v=2',
      'assets/banners/reel-social-2.jpg?v=2',
      'assets/banners/reel-social-7.jpg?v=2',
      'assets/banners/reel-social-5.jpg?v=2',
      'assets/banners/reel-social-3.jpg?v=2',
    ],
    topics: [
      { id: 'ls_economics', label: 'เศรษฐศาสตร์', img: 'assets/banners/thumb-economics.webp?v=1' },
      { id: 'ls_geography', label: 'ภูมิศาสตร์', img: 'assets/banners/thumb-geography.webp?v=1' },
    ],
  },
  history: {
    theme: 'history',
    layout: 'left',
    ghost: 'HISTORY',
    bg: 'assets/banners/bg-history.jpg?v=2',
    portrait: 'assets/banners/cutout-history.webp?v=1',
    eyebrow: '03 · ห้องเรียนสังคมศึกษา',
    motto: 'เรียนรู้อดีต เชื่อมโยงโลกปัจจุบัน',
    tricolor: false,
    subtitle: 'ย้อนรอยจุดเปลี่ยนอารยธรรมสำคัญของโลก เชื่อมโยงสู่คริสต์ศตวรรษที่ 21',
    courseId: 'cs_history',
    reels: [
      'assets/banners/bg-history.jpg?v=2',
      'assets/banners/reel-history-1.jpg?v=2',
      'assets/banners/reel-history-5.jpg?v=2',
      'assets/banners/reel-history-4.jpg?v=2',
      'assets/banners/reel-history-6.jpg?v=2',
      'assets/banners/reel-history-2.jpg?v=2',
      'assets/banners/reel-history-7.jpg?v=2',
      'assets/banners/reel-history-3.jpg?v=2',
    ],
    topics: [
      { id: 'ls_hist_world', label: 'เหตุการณ์สำคัญของโลก', img: 'assets/banners/thumb-history-events.webp?v=1' },
      { id: 'ls_hist_21c', label: 'คริสต์ศตวรรษที่ 21', img: 'assets/banners/thumb-history-21c.webp?v=1' },
    ],
  },
};

const heroBgPreloadCache = new Map();
const heroBgReadyUrls = new Set();
let preloadQueueToken = 0;

function preloadHeroBgList(urls = []) {
  const token = ++preloadQueueToken;
  const pending = urls.filter((url) => url && !heroBgPreloadCache.has(url));
  const loadNext = (idx) => {
    if (token !== preloadQueueToken || idx >= pending.length) return;
    const url = pending[idx];
    if (heroBgPreloadCache.has(url)) { loadNext(idx + 1); return; }
    const im = new Image();
    im.decoding = 'async';
    const done = (ok) => {
      if (ok) heroBgReadyUrls.add(url);
      setTimeout(() => loadNext(idx + 1), 110);
    };
    im.onload = () => {
      if (typeof im.decode === 'function') {
        im.decode().then(() => done(true)).catch(() => done(true));
      } else {
        done(true);
      }
    };
    im.onerror = () => done(false);
    im.src = url;
    heroBgPreloadCache.set(url, im);
  };
  loadNext(0);
}

function buildKineticHaloSvg(theme) {
  const accent = theme === 'social' ? '#69d1b2' : theme === 'history' ? '#f2cc80' : '#f0cb78';
  const sub = theme === 'social' ? '#eed084' : theme === 'history' ? '#e38c76' : '#6ec3e8';
  const ticks = Array.from({ length: 24 }, (_, i) => {
    const a = (i * 15 * Math.PI) / 180;
    const r1 = i % 3 === 0 ? 156 : 164;
    const r2 = 172;
    const x1 = (200 + Math.cos(a) * r1).toFixed(1);
    const y1 = (200 + Math.sin(a) * r1).toFixed(1);
    const x2 = (200 + Math.cos(a) * r2).toFixed(1);
    const y2 = (200 + Math.sin(a) * r2).toFixed(1);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${i % 6 === 0 ? accent : '#ffffff'}" stroke-opacity="${i % 3 === 0 ? '.50' : '.20'}" stroke-width="${i % 6 === 0 ? '1.8' : '1'}"/>`;
  }).join('');
  return `
    <svg viewBox="0 0 400 400" fill="none" aria-hidden="true">
      <circle cx="200" cy="200" r="184" stroke="${accent}" stroke-opacity=".24" stroke-width="1.2" stroke-dasharray="6 10"/>
      <circle cx="200" cy="200" r="168" stroke="#ffffff" stroke-opacity=".16" stroke-width="1"/>
      <circle cx="200" cy="200" r="142" stroke="${sub}" stroke-opacity=".28" stroke-width="1.2" stroke-dasharray="48 22 10 22"/>
      <circle cx="200" cy="200" r="118" stroke="#ffffff" stroke-opacity=".10" stroke-width="1"/>
      ${ticks}
    </svg>
  `;
}

/* ───────────────────────── Utilities ───────────────────────── */
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
const fmtNum = (n) => Number(n || 0).toLocaleString('th-TH');
const fmtDate = (ts) => {
  if (!ts) return '';
  try { return new Date(Number(ts)).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' }); }
  catch { return ''; }
};
const ic = (name, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

function isRecentLesson(l) {
  const ts = Number(l?.updated_at || 0);
  if (!ts) return false;
  const diff = Date.now() - ts;
  return diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000;
}

function isoDateOffset(daysFromToday) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getScheduleMeta(dueDateStr) {
  const raw = String(dueDateStr || '').trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    return { day: '--', mon: '', daysLeft: 9999, label: 'กำหนดการ', cls: 'is-upcoming', fullThai: raw || '-' };
  }
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  const target = new Date(y, m, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysLeft = Math.round((target.getTime() - today.getTime()) / 86400000);
  let label = '';
  let cls = 'is-upcoming';
  if (daysLeft < 0) { label = `ผ่านมา ${Math.abs(daysLeft)} วัน`; cls = 'is-past'; }
  else if (daysLeft === 0) { label = 'วันนี้!'; cls = 'is-today'; }
  else if (daysLeft === 1) { label = 'พรุ่งนี้'; cls = 'is-soon'; }
  else if (daysLeft <= 5) { label = `อีก ${daysLeft} วัน`; cls = 'is-soon'; }
  else { label = `อีก ${daysLeft} วัน`; cls = 'is-upcoming'; }
  return {
    day: String(d),
    mon: `${THAI_MONTHS_SHORT[m] || ''} ${String((y + 543) % 100).padStart(2, '0')}`,
    daysLeft,
    label,
    cls,
    fullThai: `${d} ${THAI_MONTHS_SHORT[m] || ''} ${y + 543}`,
  };
}

function sanitizeUrl(raw, fallback = '') {
  const v = String(raw || '').trim();
  if (!v) return fallback;
  if (v.startsWith('#') || v.startsWith('/') || v.startsWith('assets/') || v.startsWith('./assets/') || v.startsWith('data:image/')) return v;
  try {
    const u = new URL(v);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
  } catch { /* ignore */ }
  return fallback;
}

/**
 * Converts Google Slides, Canva, YouTube, and Google Drive links into clean embeddable iframe URLs
 */
function getEmbedUrl(rawUrl) {
  const safe = sanitizeUrl(rawUrl, '');
  if (!safe || !/^https?:\/\//i.test(safe)) return '';
  try {
    const u = new URL(safe);
    // Google Slides
    const gsMatch = safe.match(/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9_-]+)/);
    if (gsMatch) {
      return `https://docs.google.com/presentation/d/${gsMatch[1]}/embed?start=false&loop=false&delayms=5000`;
    }
    // Canva presentation
    if (u.hostname.includes('canva.com')) {
      const clean = safe.replace(/\/edit(\?.*)?$/, '/view');
      if (!clean.includes('embed')) {
        return clean + (clean.includes('?') ? '&embed' : '?embed');
      }
      return clean;
    }
    // YouTube
    if (u.hostname.includes('youtube.com') || u.hostname === 'youtu.be') {
      let vid = '';
      if (u.hostname === 'youtu.be') vid = u.pathname.slice(1).split('/')[0];
      else if (u.pathname.startsWith('/embed/')) return safe;
      else if (u.pathname.startsWith('/shorts/')) vid = u.pathname.split('/')[2];
      else vid = u.searchParams.get('v') || '';
      if (vid) return `https://www.youtube.com/embed/${encodeURIComponent(vid)}`;
    }
    // Google Drive PDF / File preview
    const gdMatch = safe.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (gdMatch) {
      return `https://drive.google.com/file/d/${gdMatch[1]}/preview`;
    }
    return safe;
  } catch {
    return '';
  }
}

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`tp_salt_v1:${str}`));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function compressImageFile(file, maxWidth = 1080, maxChars = 42000) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.readAsDataURL(file);
  });
  // Keep animated GIFs moving without flattening to static JPEG/WebP
  if (file.type === 'image/gif' || /\.gif$/i.test(file.name || '')) {
    if (dataUrl.length > 2600000) {
      throw new Error('ไฟล์ GIF ใหญ่เกิน 1.8 MB แนะนำให้ย่อขนาดก่อน หรือวางลิงก์ URL ของไฟล์ GIF แทนครับ');
    }
    return dataUrl;
  }
  const img = await new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'));
    im.src = dataUrl;
  });

  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;
  if (w > maxWidth) {
    h = Math.round((h * maxWidth) / w);
    w = maxWidth;
  }

  const canvas = document.createElement('canvas');
  let quality = 0.82;
  let result = '';
  for (let attempt = 0; attempt < 6; attempt++) {
    canvas.width = Math.max(120, Math.round(w));
    canvas.height = Math.max(80, Math.round(h));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    result = canvas.toDataURL('image/webp', quality);
    if (!result.startsWith('data:image/webp')) {
      result = canvas.toDataURL('image/jpeg', quality);
    }
    if (result.length <= maxChars) return result;
    quality = Math.max(0.45, quality - 0.12);
    w *= 0.82;
    h *= 0.82;
  }
  return result;
}

/* ───────────────────────── Default Seed Data ───────────────────────── */
async function createDefaultData() {
  const now = Date.now();
  const teacherHash = await sha256Hex('teacher1234');
  const studentHash = await sha256Hex('student1234');

  return {
    settings: {
      palette: 'mist',
      site_name: 'ห้องเรียนสังคมศึกษา',
      site_subtitle: 'กลุ่มสาระการเรียนรู้สังคมศึกษา ศาสนา และวัฒนธรรม',
      logo_text: 'ครู',
      logo_url: '',
      teacher_name: 'คุณครูกลุ่มสาระฯ สังคมศึกษา',
      teacher_role: 'ครูผู้สอน กลุ่มสาระการเรียนรู้สังคมศึกษา ศาสนา และวัฒนธรรม',
      teacher_bio: 'ยินดีต้อนรับนักเรียนทุกคนเข้าสู่ห้องเรียนออนไลน์ กลุ่มสาระการเรียนรู้สังคมศึกษา ศาสนา และวัฒนธรรม สามารถคลิกที่แบนเนอร์รายวิชาด้านบน หรือเลือกดูสไลด์การสอนและเนื้อหาที่ปักหมุดไว้ได้ตลอด 24 ชั่วโมง',
      student_base_count: '240',
      contact_line: '@teacher-social',
      contact_line_url: 'https://line.me',
      contact_facebook: 'ห้องเรียนสังคมศึกษา',
      contact_facebook_url: 'https://facebook.com',
      contact_email: 'teacher@school.ac.th',
      contact_phone: '02-000-0000',
      contact_office: 'ห้องพักครูกลุ่มสาระฯ สังคมศึกษา',
      contact_hours: 'จันทร์ – ศุกร์ เวลา 08:30 – 16:30 น.',
    },
    banners: [
      {
        id: 'bn_civic',
        title: 'วิชาหน้าที่พลเมือง',
        subtitle: 'เรียนรู้สิทธิ เสรีภาพ ประชาธิปไตย ความปรองดองสมานฉันท์ และวินัยในตนเอง',
        badge: 'วิชาหน้าที่พลเมือง',
        cta_label: 'เข้าเรียนวิชานี้',
        link_url: '#lessons?course=cs_civic',
        open_new_tab: false,
        image_url: '',
        image_only: false,
        hero_style: 'civic',
        theme: 'sky',
        sort_order: 1,
        is_active: true,
      },
      {
        id: 'bn_social',
        title: 'วิชาสังคมศึกษา',
        subtitle: 'เข้าใจระบบเศรษฐกิจ การจัดการทรัพยากร ภูมิศาสตร์ และสิ่งแวดล้อมของไทยและโลก',
        badge: 'วิชาสังคมศึกษา',
        cta_label: 'เข้าเรียนวิชานี้',
        link_url: '#lessons?course=cs_social',
        open_new_tab: false,
        image_url: '',
        image_only: false,
        hero_style: 'social',
        theme: 'mint',
        sort_order: 2,
        is_active: true,
      },
      {
        id: 'bn_history',
        title: 'วิชาประวัติศาสตร์',
        subtitle: 'ย้อนรอยจุดเปลี่ยนอารยธรรมสำคัญของโลก และเชื่อมโยงสู่คริสต์ศตวรรษที่ 21',
        badge: 'วิชาประวัติศาสตร์',
        cta_label: 'เข้าเรียนวิชานี้',
        link_url: '#lessons?course=cs_history',
        open_new_tab: false,
        image_url: '',
        image_only: false,
        hero_style: 'history',
        theme: 'amber',
        sort_order: 3,
        is_active: true,
      },
    ],
    courses: [
      {
        id: 'cs_civic',
        code: '',
        title: 'วิชาหน้าที่พลเมือง',
        level: '',
        category: 'หน้าที่พลเมือง',
        description: '',
        link_url: '',
        open_new_tab: false,
        image_url: 'assets/banners/course-civic.jpg?v=4',
        theme: 'sky',
        sort_order: 1,
        is_active: true,
      },
      {
        id: 'cs_social',
        code: '',
        title: 'วิชาสังคมศึกษา',
        level: '',
        category: 'สังคมศึกษา',
        description: '',
        link_url: '',
        open_new_tab: false,
        image_url: 'assets/banners/course-social.jpg?v=4',
        theme: 'mint',
        sort_order: 2,
        is_active: true,
      },
      {
        id: 'cs_history',
        code: '',
        title: 'วิชาประวัติศาสตร์',
        level: '',
        category: 'ประวัติศาสตร์',
        description: '',
        link_url: '',
        open_new_tab: false,
        image_url: 'assets/banners/course-history.jpg?v=4',
        theme: 'amber',
        sort_order: 3,
        is_active: true,
      },
    ],
    lessons: [
      {
        id: 'ls_democracy',
        course_id: 'cs_civic',
        title: 'ความเป็นพลเมืองดีตามวิถีประชาธิปไตย',
        summary: '',
        content: '',
        resource_url: '',
        resource_label: '',
        image_url: 'assets/banners/lesson-democracy.jpg?v=4',
        slide_url: '',
        is_pinned: false,
        duration: '',
        is_published: true,
        created_at: now,
      },
      {
        id: 'ls_harmony',
        course_id: 'cs_civic',
        title: 'ความปรองดองสมานฉันท์',
        summary: '',
        content: '',
        resource_url: '',
        resource_label: '',
        image_url: 'assets/banners/lesson-harmony.jpg?v=4',
        slide_url: '',
        is_pinned: false,
        duration: '',
        is_published: true,
        created_at: now - 1000 * 60 * 10,
      },
      {
        id: 'ls_discipline',
        course_id: 'cs_civic',
        title: 'วินัยในตนเอง',
        summary: '',
        content: '',
        resource_url: '',
        resource_label: '',
        image_url: 'assets/banners/lesson-discipline.jpg?v=4',
        slide_url: '',
        is_pinned: false,
        duration: '',
        is_published: true,
        created_at: now - 1000 * 60 * 20,
      },
      {
        id: 'ls_economics',
        course_id: 'cs_social',
        title: 'เศรษฐศาสตร์',
        summary: '',
        content: '',
        resource_url: '',
        resource_label: '',
        image_url: 'assets/banners/lesson-economics.jpg?v=4',
        slide_url: '',
        is_pinned: false,
        duration: '',
        is_published: true,
        created_at: now - 1000 * 60 * 30,
      },
      {
        id: 'ls_geography',
        course_id: 'cs_social',
        title: 'ภูมิศาสตร์',
        summary: '',
        content: '',
        resource_url: '',
        resource_label: '',
        image_url: 'assets/banners/lesson-geography.jpg?v=4',
        slide_url: '',
        is_pinned: false,
        duration: '',
        is_published: true,
        created_at: now - 1000 * 60 * 40,
      },
      {
        id: 'ls_hist_world',
        course_id: 'cs_history',
        title: 'เหตุการณ์สำคัญทางประวัติศาสตร์ที่มีผลต่อโลกปัจจุบัน',
        summary: '',
        content: '',
        resource_url: '',
        resource_label: '',
        image_url: 'assets/banners/lesson-history-events.jpg?v=4',
        slide_url: '',
        is_pinned: false,
        duration: '',
        is_published: true,
        created_at: now - 1000 * 60 * 50,
      },
      {
        id: 'ls_hist_21c',
        course_id: 'cs_history',
        title: 'สถานการณ์สำคัญของโลกในคริสต์ศตวรรษที่ 21',
        summary: '',
        content: '',
        resource_url: '',
        resource_label: '',
        image_url: 'assets/banners/lesson-history-21c.jpg?v=4',
        slide_url: '',
        is_pinned: false,
        duration: '',
        is_published: true,
        created_at: now - 1000 * 60 * 60,
      },
    ],
    schedules: [
      {
        id: 'sc_1',
        title: 'ส่งใบงานสรุปหน่วยการเรียนรู้',
        course_id: 'cs_civic',
        due_date: isoDateOffset(5),
        category: 'ส่งงาน',
        note: 'ส่งผ่านห้องเรียนหรือแนบลิงก์ตามที่ครูกำหนด (แก้ไข/ลบได้ในหน้าหลังบ้าน)',
        link_url: '#lessons?course=cs_civic',
        is_active: true,
        created_at: now,
      },
      {
        id: 'sc_2',
        title: 'สอบเก็บคะแนน วิชาสังคมศึกษา',
        course_id: 'cs_social',
        due_date: isoDateOffset(12),
        category: 'สอบเก็บคะแนน',
        note: 'ทบทวนหัวข้อเศรษฐศาสตร์และภูมิศาสตร์จากสไลด์การสอน',
        link_url: '#lessons?course=cs_social',
        is_active: true,
        created_at: now - 3600000,
      },
      {
        id: 'sc_3',
        title: 'นำเสนอเหตุการณ์สำคัญทางประวัติศาสตร์',
        course_id: 'cs_history',
        due_date: isoDateOffset(18),
        category: 'กิจกรรม',
        note: 'เตรียมสไลด์กลุ่มละ 5–7 นาที ตามหัวข้อที่ได้รับมอบหมาย',
        link_url: '#lessons?course=cs_history',
        is_active: true,
        created_at: now - 7200000,
      },
    ],
    announcements: [
      {
        id: 'an_1',
        title: 'ยินดีต้อนรับสู่ห้องเรียนสังคมศึกษา คลิกเลือกรายวิชาเพื่อเข้าดูหัวข้อและสไลด์การสอน',
        body: 'เลือกเรียนได้ทั้ง 3 รายวิชา ได้แก่ วิชาหน้าที่พลเมือง วิชาสังคมศึกษา และวิชาประวัติศาสตร์',
        tag: 'ประกาศสำคัญ', link_url: '#courses', is_pinned: true, is_active: true, created_at: now,
      },
      {
        id: 'an_2',
        title: 'คุณครูสามารถล็อกอินเพื่ออัปโหลดรูปแบนเนอร์เพิ่ม ฝังสไลด์ Canva/Google Slides และปักหมุดเนื้อหาได้เลย',
        body: 'เข้าสู่ระบบด้วยบัญชีคุณครู (teacher / teacher1234) เพื่อจัดการแบนเนอร์ ฝังสไลด์การสอน และเชื่อม Google Sheets',
        tag: 'แนะนำ', link_url: '#lessons', is_pinned: false, is_active: true, created_at: now - 3600000,
      },
    ],
    users: [
      { id: 'u_admin', username: 'teacher', pass_hash: teacherHash, role: 'admin', display_name: 'คุณครูผู้สอน (แอดมิน)', classroom: 'ผู้ดูแลระบบ', email: 'teacher@school.ac.th', created_at: now },
      { id: 'u_st1', username: 'student', pass_hash: studentHash, role: 'student', display_name: 'นักเรียนตัวอย่าง 1', classroom: 'ม.4/1', email: 'student@school.ac.th', created_at: now - 5000 },
      { id: 'u_st2', username: 'student2', pass_hash: studentHash, role: 'student', display_name: 'นักเรียนตัวอย่าง 2', classroom: 'ม.5/2', email: 'student2@school.ac.th', created_at: now - 9000 },
    ],
    messages: [],
  };
}

/* ───────────────────────── App State ───────────────────────── */
const state = {
  data: null,
  user: null,
  gasUrl: '',
  syncStatus: 'local',
  syncLabel: 'โหมดเครื่องนี้',
  route: 'home',
  adminTab: 'banners',
  slideIndex: 0,
  annIndex: 0,
  courseFilter: 'ทั้งหมด',
  courseSearch: '',
  lessonCourseFilter: '',
  lessonSearch: '',
  lessonPinnedOnly: false,
  pendingLessonId: '',
  deferredInstallPrompt: null,
  uiPrefs: { mode: 'light', fontScale: 'md' },
};

let slideTimer = null;
let reelTimer = null;
let heroObserver = null;

function saveLocal() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data)); } catch { /* quota */ }
}

function loadUiPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(UI_PREFS_KEY) || 'null');
    if (raw) {
      state.uiPrefs.mode = raw.mode === 'dark' ? 'dark' : 'light';
      state.uiPrefs.fontScale = ['md', 'lg', 'xl'].includes(raw.fontScale) ? raw.fontScale : 'md';
    }
  } catch { /* ignore */ }
}

function saveUiPrefs() {
  try { localStorage.setItem(UI_PREFS_KEY, JSON.stringify(state.uiPrefs)); } catch { /* ignore */ }
}

function applyUiPrefs() {
  const isDark = state.uiPrefs.mode === 'dark';
  document.documentElement.setAttribute('data-mode', isDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-font', state.uiPrefs.fontScale || 'md');
  applyPalette();
}

function loadSession() {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (raw && raw.id && state.data?.users) {
      const found = state.data.users.find((u) => u.id === raw.id);
      if (found) state.user = found;
    }
  } catch { /* ignore */ }
}

function saveSession(user) {
  state.user = user || null;
  try {
    if (user) localStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id }));
    else localStorage.removeItem(SESSION_KEY);
  } catch { /* ignore */ }
}

function applyPalette() {
  const raw = state.data?.settings?.palette || 'mist';
  const pal = ['mist', 'sky', 'mint'].includes(raw) ? raw : 'mist';
  document.documentElement.setAttribute('data-palette', pal);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    if (state.uiPrefs.mode === 'dark') {
      meta.content = '#0f1923';
    } else {
      meta.content = pal === 'mint' ? '#4c8f7b' : pal === 'sky' ? '#4b82ad' : '#45829c';
    }
  }
}

/* ───────────────────────── Google Apps Script Sync ───────────────────────── */
function setSyncUi(status, label) {
  state.syncStatus = status;
  state.syncLabel = label;
  const el = document.getElementById('sync-pill');
  if (!el) return;
  el.className = `sync-pill ${status === 'ok' ? 'ok' : status === 'syncing' ? 'warn' : status === 'err' ? 'bad' : ''}`;
  const sp = el.querySelector('span');
  if (sp) sp.textContent = label;
}

async function gasPost(action, data) {
  if (!state.gasUrl) return null;
  setSyncUi('syncing', 'กำลังซิงก์…');
  try {
    const res = await fetch(state.gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, data }),
      redirect: 'follow',
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Apps Script error');
    setSyncUi('ok', 'ซิงก์ Google Sheets');
    return json;
  } catch (err) {
    console.warn('GAS POST error:', err);
    setSyncUi('err', 'ซิงก์ไม่สำเร็จ');
    return null;
  }
}

function upgradeLegacyHeroBanners(list) {
  let changed = false;
  const next = (list || []).map((b) => {
    if (typeof b.image_url === 'string') {
      const m = b.image_url.match(/^assets\/banners\/hero-(civic|social|history)\.(gif|webp|png|jpg)(\?.*)?$/);
      if (m) {
        changed = true;
        const kp = KINETIC_HERO_PRESETS[m[1]];
        return {
          ...b,
          hero_style: m[1],
          image_url: '',
          image_only: false,
          subtitle: b.subtitle || kp?.subtitle || '',
        };
      }
    }
    return b;
  });
  return { banners: next, changed };
}

async function syncFromGas(silent = true) {
  if (!state.gasUrl) {
    setSyncUi('local', 'โหมดเครื่องนี้');
    return false;
  }
  setSyncUi('syncing', 'กำลังซิงก์…');
  try {
    const sep = state.gasUrl.includes('?') ? '&' : '?';
    const res = await fetch(`${state.gasUrl}${sep}action=sync&t=${Date.now()}`, { redirect: 'follow' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Sync failed');

    const hasRemote = (json.banners?.length || 0) > 0 || (json.courses?.length || 0) > 0 || Object.keys(json.settings || {}).length > 0;
    if (!hasRemote) {
      await gasPost('seedAll', state.data);
      setSyncUi('ok', 'เชื่อมต่อแล้ว');
      if (!silent) toast('เชื่อมต่อและสร้างตารางเริ่มต้นใน Google Sheets แล้ว!');
      return true;
    }

    if (json.settings && Object.keys(json.settings).length) {
      state.data.settings = { ...state.data.settings, ...json.settings };
    }
    if (Array.isArray(json.banners)) state.data.banners = upgradeLegacyHeroBanners(json.banners).banners;
    if (Array.isArray(json.courses)) state.data.courses = json.courses;
    if (Array.isArray(json.lessons)) state.data.lessons = json.lessons;
    if (Array.isArray(json.schedules)) state.data.schedules = json.schedules;
    if (Array.isArray(json.announcements)) state.data.announcements = json.announcements;
    if (Array.isArray(json.users) && json.users.length) state.data.users = json.users;
    if (Array.isArray(json.messages)) state.data.messages = json.messages;

    // Merge cloud classroom attendance logs & face overrides quietly into localStorage (zero AI load!)
    if (Array.isArray(json.attendance) && json.attendance.length) {
      try {
        const localAtt = JSON.parse(localStorage.getItem('tp_attendance_logs_v1') || '[]');
        const map = new Map((Array.isArray(localAtt) ? localAtt : []).map((r) => [r.id, r]));
        json.attendance.forEach((r) => {
          if (!r?.id) return;
          const prev = map.get(r.id);
          if (!prev || Number(r.updated_at || 0) >= Number(prev.updated_at || 0)) map.set(r.id, r);
        });
        localStorage.setItem('tp_attendance_logs_v1', JSON.stringify([...map.values()]));
      } catch { /* ignore */ }
    }
    if (Array.isArray(json.face_overrides) && json.face_overrides.length) {
      try {
        const localF = JSON.parse(localStorage.getItem('tp_attendance_custom_faces_v1') || '{}');
        const map = localF && typeof localF === 'object' ? localF : {};
        json.face_overrides.forEach((f) => {
          if (!f?.code) return;
          const prev = map[f.code];
          if (!prev || Number(f.updated_at || 0) >= Number(prev.updated_at || 0)) map[f.code] = f;
        });
        localStorage.setItem('tp_attendance_custom_faces_v1', JSON.stringify(map));
      } catch { /* ignore */ }
    }
    if (Array.isArray(json.student_overrides) && json.student_overrides.length) {
      try {
        const localS = JSON.parse(localStorage.getItem('tp_attendance_student_overrides_v1') || '{}');
        const map = localS && typeof localS === 'object' ? localS : {};
        json.student_overrides.forEach((st) => {
          if (!st?.code) return;
          const prev = map[st.code];
          if (!prev || Number(st.updated_at || 0) >= Number(prev.updated_at || 0)) map[st.code] = st;
        });
        localStorage.setItem('tp_attendance_student_overrides_v1', JSON.stringify(map));
        if (attendanceMod?.mergeCloudStudentOverrides) {
          attendanceMod.mergeCloudStudentOverrides(json.student_overrides);
        }
      } catch { /* ignore */ }
    }

    saveLocal();
    loadSession();
    applyPalette();
    setSyncUi('ok', 'ซิงก์ Google Sheets');
    if (!silent) toast(`ซิงก์ข้อมูลจาก "${json.sheet || 'Google Sheets'}" สำเร็จ!`);
    render();
    return true;
  } catch (err) {
    console.warn('GAS sync failed:', err);
    setSyncUi('err', 'เชื่อม Sheets ไม่ได้');
    if (!silent) toast('ไม่สามารถเชื่อมต่อ Apps Script URL ได้ กรุณาตรวจสอบสิทธิ์ Deploy (Anyone)', 'err');
    return false;
  }
}

/* ───────────────────────── Toasts & Modals ───────────────────────── */
function toast(msg, type = 'ok') {
  const root = document.getElementById('toasts');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${ic(type === 'err' ? 'x' : 'check', 'ic-sm')}<span>${esc(msg)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'opacity .2s, transform .2s';
    setTimeout(() => el.remove(), 220);
  }, 3000);
}

function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}

function openModal(title, bodyHtml, { large = false, onMount = null } = {}) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-backdrop" id="active-backdrop">
      <div class="modal ${large ? 'lg' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="modal-head">
          <h3>${esc(title)}</h3>
          <button type="button" class="icon-btn" data-close-modal aria-label="ปิด">${ic('x', 'ic-sm')}</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
      </div>
    </div>
  `;
  const bd = document.getElementById('active-backdrop');
  bd.addEventListener('click', (e) => {
    if (e.target === bd || e.target.closest('[data-close-modal]')) closeModal();
  });
  if (typeof onMount === 'function') onMount(bd);
}

/* ───────────────────────── Stats, Helpers & Routing ───────────────────────── */
function getStats() {
  const d = state.data;
  const baseStudents = Math.max(0, parseInt(d.settings.student_base_count || '0', 10) || 0);
  const regStudents = d.users.filter((u) => u.role === 'student').length;
  const activeCourses = d.courses.filter((c) => c.is_active !== false);
  const pubLessons = d.lessons.filter((l) => l.is_published !== false);
  const unread = d.messages.filter((m) => !m.is_read).length;
  return {
    studentsCount: baseStudents + regStudents,
    regStudents,
    coursesCount: activeCourses.length,
    lessonsCount: pubLessons.length,
    unreadMessages: unread,
  };
}

let attendanceCourseParam = '';
let attendanceRoomParam = '';
let attendanceMod = null;
let attendanceModPromise = null;

function loadAttendanceMod() {
  if (attendanceMod) return Promise.resolve(attendanceMod);
  if (!attendanceModPromise) {
    attendanceModPromise = import('./attendance.js?v=2').then((m) => {
      attendanceMod = m;
      return m;
    }).catch((err) => {
      attendanceModPromise = null;
      throw err;
    });
  }
  return attendanceModPromise;
}

function buildAttendanceHost() {
  return {
    toast,
    openModal: (title, html, onMount) => openModal(title, html, { large: true, onMount }),
    closeModal,
    getCurrentUser: () => state.user,
    openLogin: () => openAuthModal('login'),
    pushAttendanceRecord: (rec) => gasPost('upsertAttendance', rec),
    deleteAttendanceRecord: (id) => gasPost('deleteAttendance', { id }),
    pushFaceOverride: (item) => gasPost('upsertFaceOverride', item),
    pushStudentOverride: (item) => gasPost('upsertStudentOverride', item),
    deleteStudentOverride: (code) => gasPost('deleteStudentOverride', { code }),
  };
}

function parseHash() {
  const raw = (window.location.hash || '#home').replace(/^#/, '');
  const [pathPart, queryPart = ''] = raw.split('?');
  state.route = ['home', 'courses', 'lessons', 'attendance', 'students', 'contact', 'admin'].includes(pathPart) ? pathPart : 'home';
  const params = new URLSearchParams(queryPart);
  if (state.route === 'lessons' && params.get('course')) {
    state.lessonCourseFilter = params.get('course');
  }
  if (state.route === 'attendance') {
    if (params.get('course')) attendanceCourseParam = params.get('course');
    if (params.get('room')) attendanceRoomParam = params.get('room');
  }
  const lsId = params.get('lesson');
  if (lsId) {
    state.pendingLessonId = lsId;
  }
}

function navigateLink(url, openNewTab = false) {
  const target = sanitizeUrl(url, '');
  if (!target) return;
  if (target.startsWith('#')) {
    window.location.hash = target;
    return;
  }
  window.open(target, openNewTab ? '_blank' : '_self', 'noopener,noreferrer');
}

function positionNavSlider() {
  const nav = document.getElementById('desk-nav');
  const slider = document.getElementById('nav-slider');
  if (nav && slider) {
    const active = nav.querySelector('.desk-tab.active');
    if (active && active.offsetWidth > 0) {
      nav.classList.add('has-slider');
      slider.style.width = `${active.offsetWidth}px`;
      slider.style.transform = `translateX(${active.offsetLeft}px)`;
    }
  }
  const tabbar = document.getElementById('mobile-tabbar');
  const tSlider = document.getElementById('tab-slider');
  if (tabbar && tSlider) {
    const tActive = tabbar.querySelector('.tab-item.active');
    if (tActive && tActive.offsetWidth > 0) {
      tabbar.classList.add('has-slider');
      tSlider.style.width = `${tActive.offsetWidth}px`;
      tSlider.style.transform = `translateX(${tActive.offsetLeft}px)`;
    }
  }
}

/* ───────────────────────── Main Render Shell ───────────────────────── */
function stopSlideTimer() {
  if (slideTimer) { clearInterval(slideTimer); slideTimer = null; }
  if (reelTimer) { clearInterval(reelTimer); reelTimer = null; }
  if (heroObserver) { heroObserver.disconnect(); heroObserver = null; }
  if (attendanceMod) {
    const keepMounted = state.route === 'attendance' || state.route === 'students' || (state.route === 'admin' && state.adminTab === 'students');
    if (!keepMounted) {
      try { attendanceMod.unmountAttendanceView(); } catch { /* ignore */ }
    }
  }
}

function render() {
  stopSlideTimer();
  const s = state.data.settings;
  const stats = getStats();
  const isAdmin = state.user?.role === 'admin';
  const isDark = state.uiPrefs.mode === 'dark';
  const fontScale = state.uiPrefs.fontScale || 'md';
  const fontLabel = fontScale === 'xl' ? 'ก++' : fontScale === 'lg' ? 'ก+' : 'ก';
  document.title = s.site_name || 'ห้องเรียนออนไลน์คุณครู';

  if (state.route === 'admin' && !isAdmin) {
    state.route = 'home';
    window.location.hash = '#home';
    toast('กรุณาเข้าสู่ระบบด้วยบัญชีคุณครูเพื่อเข้าหน้าแอดมิน', 'err');
  }

  const navItems = [
    { id: 'home', label: 'หน้าหลัก', icon: 'home' },
    { id: 'courses', label: 'รายวิชา', icon: 'list' },
    { id: 'lessons', label: 'เนื้อหา', icon: 'book' },
    { id: 'attendance', label: 'เช็คชื่อ', icon: 'scan' },
    { id: 'contact', label: 'ติดต่อ', icon: 'phone' },
  ];
  if (isAdmin) navItems.push({ id: 'admin', label: 'หลังบ้าน', icon: 'shield', badge: stats.unreadMessages });

  const syncClass = state.syncStatus === 'ok' ? 'ok' : state.syncStatus === 'syncing' ? 'warn' : state.syncStatus === 'err' ? 'bad' : '';

  document.getElementById('app').innerHTML = `
    <header class="topbar">
      <div class="topbar-inner">
        <a href="#home" class="brand" aria-label="หน้าหลัก">
          <span class="brand-mark">
            ${s.logo_url ? `<img src="${esc(s.logo_url)}" alt="logo" />` : ic('grad')}
          </span>
          <div class="brand-text">
            <b>${esc(s.site_name || 'ห้องเรียนออนไลน์คุณครู')}</b>
            <small>${esc(s.site_subtitle || 'พอร์ทัลการเรียนรู้ออนไลน์')}</small>
          </div>
        </a>

        <nav class="desk-nav" id="desk-nav" aria-label="เมนูหลัก">
          <span class="nav-slider" id="nav-slider" aria-hidden="true"></span>
          ${navItems.map((n) => `
            <a href="#${n.id}" class="desk-tab ${state.route === n.id ? 'active' : ''}">
              ${ic(n.icon)} ${n.label}
              ${n.badge ? `<span class="dot-badge">${n.badge}</span>` : ''}
            </a>
          `).join('')}
        </nav>

        <div class="top-actions">
          <button type="button" class="sync-pill ${syncClass}" id="sync-pill" title="สถานะการเชื่อมต่อ Google Sheets">
            ${ic('cloud')}<span>${esc(state.syncLabel)}</span>
          </button>
          <button type="button" class="font-scale-btn hide-mobile ${fontScale !== 'md' ? 'active' : ''}" id="btn-font-scale" title="ปรับขนาดตัวอักษร (ปกติ / ใหญ่ / โปรเจกเตอร์)">
            ${fontLabel}
          </button>
          <button type="button" class="top-icon-btn" id="btn-theme-mode" title="${isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดถนอมสายตา (Dark Mode)'}" aria-label="สลับโหมดสีหน้าจอ">
            ${ic(isDark ? 'sun' : 'moon')}
          </button>
          <button type="button" class="top-icon-btn" id="btn-qr" title="QR Code แชร์ลิงก์เว็บ">
            ${ic('qr')}<span>QR เว็บ</span>
          </button>
          ${state.user ? `
            <span class="staff-chip" title="${esc(state.user.username)}">
              <span class="staff-av">${esc((state.user.display_name || 'U')[0])}</span>
              <span>${esc(state.user.display_name)}</span>
            </span>
            <button type="button" class="top-icon-btn logout-btn" id="btn-logout" title="ออกจากระบบ">
              ${ic('logout')}<span>ออก</span>
            </button>
          ` : `
            <button type="button" class="btn sm primary" id="btn-login">เข้าสู่ระบบ</button>
            <button type="button" class="btn sm hide-mobile" id="btn-register">สมัคร</button>
          `}
        </div>
      </div>
    </header>

    <main class="main-shell" id="view-root"></main>

    <footer class="footer">
      <div class="topbar-inner" style="height:auto;flex-wrap:wrap;">
        <span>© ${new Date().getFullYear() + 543} ${esc(s.site_name)} · ${esc(s.teacher_name)}</span>
        <div class="row-wrap" style="gap:12px;">
          <button type="button" class="btn xs ghost" id="footer-font-scale" title="ปรับขนาดตัวอักษร">${ic('type', 'ic-sm')} ตัวอักษร: ${fontLabel}</button>
          ${state.deferredInstallPrompt ? `<button type="button" class="btn xs soft" id="btn-install-pwa">${ic('download', 'ic-sm')} ติดตั้งแอป</button>` : ''}
          <a href="#home" class="muted">หน้าหลัก</a>
          <a href="#courses" class="muted">รายวิชา</a>
          <a href="#lessons" class="muted">เนื้อหา</a>
          <a href="#attendance" class="muted">เช็คชื่อ</a>
          <a href="#contact" class="muted">ติดต่อ</a>
        </div>
      </div>
    </footer>

    <nav class="tabbar" id="mobile-tabbar" aria-label="เมนูมือถือ">
      <span class="tab-slider" id="tab-slider" aria-hidden="true"></span>
      ${navItems.map((n) => `
        <a href="#${n.id}" class="tab-item ${state.route === n.id ? 'active' : ''}">
          ${ic(n.icon)}<span>${n.label}</span>
        </a>
      `).join('')}
    </nav>
  `;

  requestAnimationFrame(positionNavSlider);

  const cycleFontScale = () => {
    const order = ['md', 'lg', 'xl'];
    const labels = { md: 'ขนาดตัวอักษรปกติ', lg: 'ขนาดตัวอักษรใหญ่ (อ่านง่าย)', xl: 'ขนาดใหญ่พิเศษ (ฉายหน้าห้อง)' };
    const next = order[(order.indexOf(state.uiPrefs.fontScale || 'md') + 1) % order.length];
    state.uiPrefs.fontScale = next;
    saveUiPrefs();
    applyUiPrefs();
    toast(labels[next]);
    render();
  };

  document.getElementById('btn-theme-mode')?.addEventListener('click', () => {
    state.uiPrefs.mode = state.uiPrefs.mode === 'dark' ? 'light' : 'dark';
    saveUiPrefs();
    applyUiPrefs();
    toast(state.uiPrefs.mode === 'dark' ? 'เปิดโหมดถนอมสายตา (Dark Mode)' : 'สลับเป็นโหมดสว่างแล้ว');
    render();
  });
  document.getElementById('btn-font-scale')?.addEventListener('click', cycleFontScale);
  document.getElementById('footer-font-scale')?.addEventListener('click', cycleFontScale);
  document.getElementById('btn-install-pwa')?.addEventListener('click', async () => {
    const ev = state.deferredInstallPrompt;
    if (!ev) return;
    ev.prompt();
    try { await ev.userChoice; } catch { /* ignore */ }
    state.deferredInstallPrompt = null;
    render();
  });

  document.getElementById('btn-login')?.addEventListener('click', () => openAuthModal('login'));
  document.getElementById('btn-register')?.addEventListener('click', () => openAuthModal('register'));
  document.getElementById('btn-qr')?.addEventListener('click', () => openQrModal());
  document.getElementById('sync-pill')?.addEventListener('click', () => {
    if (state.gasUrl) syncFromGas(false);
    else if (isAdmin) { state.adminTab = 'settings'; window.location.hash = '#admin'; }
    else openAuthModal('login');
  });
  document.getElementById('btn-logout')?.addEventListener('click', () => {
    saveSession(null);
    toast('ออกจากระบบเรียบร้อยแล้ว');
    if (state.route === 'admin' || state.route === 'students') window.location.hash = '#home';
    else render();
  });

  const view = document.getElementById('view-root');
  if (state.route === 'home') renderHome(view);
  else if (state.route === 'courses') renderCourses(view);
  else if (state.route === 'lessons') renderLessons(view);
  else if (state.route === 'attendance') {
    view.innerHTML = '<div class="card" style="padding:36px;text-align:center;"><b>กำลังเปิดระบบสแกนหน้าเช็คชื่อ…</b><p class="muted sm" style="margin-top:6px;">InsightFace 106 จุด + ArcFace 512 มิติ</p></div>';
    const reqCourse = attendanceCourseParam;
    const reqRoom = attendanceRoomParam;
    attendanceCourseParam = '';
    attendanceRoomParam = '';
    loadAttendanceMod().then((mod) => {
      if (state.route !== 'attendance') return;
      mod.mountAttendanceView(view, buildAttendanceHost(), reqCourse, reqRoom);
    }).catch((err) => {
      console.error('Failed to load attendance module:', err);
      view.innerHTML = '<div class="card" style="padding:32px;text-align:center;"><b>ไม่สามารถโหลดระบบเช็คชื่อได้</b><p class="muted sm">กรุณารีเฟรชหน้าเว็บแล้วลองอีกครั้ง</p></div>';
    });
  }
  else if (state.route === 'students') {
    if (!isAdmin) {
      view.innerHTML = `
        <div class="card" style="padding:38px 24px;text-align:center;max-width:480px;margin:24px auto;">
          <div style="font-size:32px;margin-bottom:8px;">👩‍🏫</div>
          <h2 style="font-size:20px;margin-bottom:6px;">หน้าจัดการรายชื่อนักเรียน (สำหรับคุณครู)</h2>
          <p class="muted sm" style="margin-bottom:16px;">กรุณาเข้าสู่ระบบด้วยบัญชีคุณครูเพื่อเพิ่ม แก้ไข หรือลบรายชื่อนักเรียน</p>
          <div class="row-wrap" style="justify-content:center;gap:8px;">
            <button type="button" class="btn primary" id="stu-guard-login">เข้าสู่ระบบคุณครู</button>
            <a href="#attendance" class="btn soft">ไปหน้าสแกนเช็คชื่อ</a>
          </div>
        </div>
      `;
      view.querySelector('#stu-guard-login')?.addEventListener('click', () => openAuthModal('login'));
    } else {
      view.innerHTML = '<div class="card" style="padding:36px;text-align:center;"><b>กำลังเปิดหน้าจัดการรายชื่อนักเรียน…</b></div>';
      loadAttendanceMod().then((mod) => {
        if (state.route !== 'students') return;
        mod.mountStudentsView(view, buildAttendanceHost(), { embedded: false });
      }).catch((err) => {
        console.error('Failed to load students manager:', err);
        view.innerHTML = '<div class="card" style="padding:32px;text-align:center;"><b>ไม่สามารถโหลดรายชื่อนักเรียนได้</b></div>';
      });
    }
  }
  else if (state.route === 'contact') renderContact(view);
  else if (state.route === 'admin') renderAdmin(view);

  if (state.pendingLessonId) {
    const targetId = state.pendingLessonId;
    state.pendingLessonId = '';
    const found = (state.data.lessons || []).find((x) => String(x.id) === String(targetId));
    if (found) {
      requestAnimationFrame(() => openLessonModal(found));
    }
  }
}

/* ───────────────────────── HOME VIEW ───────────────────────── */
function renderHome(root) {
  const s = state.data.settings;
  const stats = getStats();
  const isAdmin = state.user?.role === 'admin';
  const banners = state.data.banners
    .filter((b) => b.is_active !== false)
    .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  const courses = state.data.courses
    .filter((c) => c.is_active !== false)
    .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  const allLessons = state.data.lessons
    .filter((l) => l.is_published !== false)
    .sort((a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0) || (Number(b.created_at) || 0) - (Number(a.created_at) || 0));
  const pinnedLessons = allLessons.filter((l) => l.is_pinned);
  const announcements = state.data.announcements
    .filter((a) => a.is_active !== false)
    .sort((a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0) || (Number(b.created_at) || 0) - (Number(a.created_at) || 0));
  const schedules = (state.data.schedules || [])
    .filter((sc) => sc.is_active !== false)
    .map((sc) => ({ ...sc, _meta: getScheduleMeta(sc.due_date) }))
    .filter((sc) => sc._meta.daysLeft >= -2)
    .sort((a, b) => a._meta.daysLeft - b._meta.daysLeft);

  if (state.slideIndex >= banners.length) state.slideIndex = 0;
  if (state.annIndex >= announcements.length) state.annIndex = 0;
  const activeAnn = announcements[state.annIndex] || null;

  root.innerHTML = `
    <div class="stack">

      ${isAdmin ? `
        <div class="teacher-quickbar">
          <span class="sm" style="font-weight:700;color:var(--pri-deep);display:inline-flex;align-items:center;gap:6px;">
            ${ic('shield', 'ic-sm')} โหมดคุณครู (ทางลัดเพิ่มข้อมูล)
          </span>
          <div class="row-wrap" style="gap:7px;">
            <a href="#students" class="btn xs soft">${ic('users', 'ic-sm')} จัดการนักเรียน (เพิ่ม/ลบ)</a>
            <button type="button" class="btn xs primary" id="qb-banner">${ic('image', 'ic-sm')} + เพิ่มรูปแบนเนอร์</button>
            <button type="button" class="btn xs" id="qb-lesson">${ic('slides', 'ic-sm')} + เพิ่มเนื้อหา / สไลด์</button>
            <button type="button" class="btn xs" id="qb-schedule">${ic('calendar', 'ic-sm')} + เพิ่มกำหนดการ</button>
            <button type="button" class="btn xs" id="qb-course">${ic('list', 'ic-sm')} + เพิ่มรายวิชา</button>
            <button type="button" class="btn xs" id="qb-ann">${ic('megaphone', 'ic-sm')} + เพิ่มประกาศ</button>
          </div>
        </div>
      ` : ''}

      <!-- 1. AUTO-SLIDING HERO CLICKABLE BANNER CAROUSEL -->
      <section class="hero-stage" id="hero-stage" style="--slide-ms:10500ms;" aria-label="แบนเนอร์ประชาสัมพันธ์">
        ${banners.length ? (() => {
          const curBanner = banners[state.slideIndex] || banners[0];
          const resolveKineticPreset = (b) => {
            if (b.image_url) return null;
            const key = b.hero_style || (b.id === 'bn_civic' ? 'civic' : b.id === 'bn_social' ? 'social' : b.id === 'bn_history' ? 'history' : '');
            return key ? KINETIC_HERO_PRESETS[key] || null : null;
          };
          const formatHeroTitle = (raw) => {
            const txt = String(raw || '').trim();
            if (txt.startsWith('วิชา') && txt.length > 4) {
              return `<span class="khero-title-pre">วิชา</span><span class="khero-title-main">${esc(txt.slice(4))}</span>`;
            }
            return `<span class="khero-title-main">${esc(txt)}</span>`;
          };
          return `
            <div class="hero-viewport">
              <div class="hero-track" id="hero-track" style="transform:translate3d(-${state.slideIndex * 100}%,0,0);">
                ${banners.map((b, idx) => {
                  const kp = resolveKineticPreset(b);
                  if (kp) {
                    const firstBg = (kp.reels && kp.reels[0]) || kp.bg;
                    const layout = kp.layout || 'right';
                    const eyebrowHtml = `
                      <div class="khero-eyebrow khero-stagger d1">
                        ${kp.tricolor ? '<span class="khero-tricolor" aria-hidden="true"><i></i><i></i><i></i></span>' : '<span class="khero-dot" aria-hidden="true"></span>'}
                        <span>${esc(kp.eyebrow)}</span>
                      </div>
                    `;
                    const titleHtml = `<h1 class="khero-title khero-stagger d2">${formatHeroTitle(b.title)}</h1>`;
                    const mottoHtml = kp.motto ? `
                      <div class="khero-motto-row khero-stagger d2">
                        <span class="khero-gold-rule" aria-hidden="true"></span>
                        <span class="khero-script"><span class="khero-script-orn" aria-hidden="true">✦</span><span>${esc(kp.motto)}</span></span>
                      </div>
                    ` : '';
                    const subHtml = `<p class="khero-sub khero-stagger d2">${esc(b.subtitle || kp.subtitle)}</p>`;
                    const topicsHtml = `
                      <div class="khero-topics khero-stagger d3">
                        ${kp.topics.map((t) => `
                          <button type="button" class="khero-topic-chip" data-hero-lesson="${esc(t.id)}" title="เปิดหัวข้อ ${esc(t.label)}">
                            <img src="${esc(t.img)}" alt="" width="24" height="24" loading="eager" decoding="async" />
                            <span>${esc(t.label)}</span>
                          </button>
                        `).join('')}
                      </div>
                    `;
                    const ctaHtml = `
                      <div class="khero-actions khero-stagger d4">
                        <span class="khero-cta">
                          <span>${esc(b.cta_label || 'เข้าเรียนวิชานี้')}</span>
                          <span class="khero-cta-ic">${ic(b.open_new_tab ? 'ext' : 'arrow', 'ic-sm')}</span>
                        </span>
                      </div>
                    `;
                    const copyHtml = layout === 'center'
                      ? `
                        <div class="khero-copy khero-copy-left">
                          ${eyebrowHtml}
                          ${titleHtml}
                          ${mottoHtml}
                        </div>
                        <div class="khero-copy khero-copy-right">
                          ${subHtml}
                          ${topicsHtml}
                          ${ctaHtml}
                        </div>
                      `
                      : `
                        <div class="khero-copy">
                          ${eyebrowHtml}
                          ${titleHtml}
                          ${mottoHtml}
                          ${subHtml}
                          ${topicsHtml}
                          ${ctaHtml}
                        </div>
                      `;
                    return `
                      <div class="hero-slide khero ${idx === state.slideIndex ? 'active' : ''}"
                           data-ktheme="${esc(kp.theme)}"
                           data-klayout="${esc(layout)}"
                           data-kkey="${esc(kp.theme)}"
                           data-slide-idx="${idx}"
                           data-reel-idx="0"
                           data-link="${esc(b.link_url || '#courses')}"
                           data-new-tab="${b.open_new_tab ? '1' : '0'}"
                           role="link" tabindex="${idx === state.slideIndex ? '0' : '-1'}">

                        <div class="khero-bg-wrap" aria-hidden="true">
                          <img class="khero-bg" src="${esc(firstBg)}" alt="" loading="${idx === 0 ? 'eager' : 'lazy'}" decoding="async" />
                        </div>
                        <div class="khero-scrim" aria-hidden="true"></div>

                        <div class="khero-ghost-wrap" aria-hidden="true">
                          <span class="khero-ghost-word">${esc(kp.ghost)}</span>
                        </div>

                        <div class="khero-halo" aria-hidden="true">
                          ${buildKineticHaloSvg(kp.theme)}
                        </div>

                        <div class="khero-portrait-wrap" aria-hidden="true">
                          <img class="khero-portrait" src="${esc(kp.portrait)}" alt="${esc(s.teacher_name || 'คุณครูผู้สอน')}" loading="eager" decoding="async" />
                        </div>

                        ${copyHtml}
                      </div>
                    `;
                  }
                  const isImgOnly = Boolean(b.image_url && b.image_only);
                  return `
                    <div class="hero-slide ${idx === state.slideIndex ? 'active' : ''} ${b.image_url ? 'has-image' : `bg-${esc(b.theme || 'mist')}`} ${isImgOnly ? 'image-only' : ''}"
                         data-slide-idx="${idx}"
                         data-link="${esc(b.link_url || '#courses')}"
                         data-new-tab="${b.open_new_tab ? '1' : '0'}"
                         role="link" tabindex="${idx === state.slideIndex ? '0' : '-1'}"
                         style="${b.image_url && !isImgOnly ? `background-image:url('${esc(b.image_url)}')` : ''}">
                      ${isImgOnly ? `
                        <img class="hero-banner-img" src="${esc(b.image_url)}" alt="${esc(b.title)}" />
                      ` : `
                        <div class="hero-copy">
                          ${b.badge ? `<span class="hero-pill"><span class="live-dot"></span>${esc(b.badge)}</span>` : ''}
                          <h1 class="hero-title">${esc(b.title)}</h1>
                          ${b.subtitle ? `<p class="hero-sub">${esc(b.subtitle)}</p>` : ''}
                          <div class="hero-actions">
                            <span class="hero-cta">
                              <span>${esc(b.cta_label || 'กดเพื่อไปต่อ')}</span>
                              <span class="arrow">${ic(b.open_new_tab ? 'ext' : 'arrow', 'ic-sm')}</span>
                            </span>
                            <span class="hero-hint">คลิกที่แบนเนอร์เพื่อไปต่อ</span>
                          </div>
                        </div>
                        ${!b.image_url ? `
                          <div class="hero-art" aria-hidden="true">
                            <svg><use href="#art-portal"/></svg>
                          </div>
                        ` : ''}
                      `}
                    </div>
                  `;
                }).join('')}
              </div>
              ${banners.length > 1 ? `
                <button type="button" class="hero-float-arrow prev" id="hero-float-prev" aria-label="แบนเนอร์ก่อนหน้า">${ic('chev-l')}</button>
                <button type="button" class="hero-float-arrow next" id="hero-float-next" aria-label="แบนเนอร์ถัดไป">${ic('chev-r')}</button>
              ` : ''}
            </div>

            ${banners.some((b) => b.image_url && b.image_only) ? `
              <div class="hero-footer-bar">
                <div class="hero-footer-info" id="hero-footer-go" title="คลิกเพื่อไปยังปลายทางของแบนเนอร์นี้">
                  <span class="badge pri" id="hero-footer-badge">${esc(curBanner.badge || 'แบนเนอร์')}</span>
                  <span class="hero-footer-title" id="hero-footer-title">${esc(curBanner.title)}</span>
                </div>
                <div class="hero-footer-controls">
                  <button type="button" class="btn xs primary" id="hero-footer-cta">
                    <span id="hero-footer-cta-txt">${esc(curBanner.cta_label || 'กดไปต่อ')}</span>
                    ${ic('arrow', 'ic-sm')}
                  </button>
                  ${banners.length > 1 ? `
                    <span class="hero-slide-count num hide-mobile" id="hero-slide-count">${state.slideIndex + 1}/${banners.length}</span>
                    <button type="button" class="icon-btn" style="width:30px;height:30px;" id="hero-prev" aria-label="ก่อนหน้า">${ic('chev-l', 'ic-sm')}</button>
                    <button type="button" class="icon-btn" style="width:30px;height:30px;" id="hero-next" aria-label="ถัดไป">${ic('chev-r', 'ic-sm')}</button>
                  ` : ''}
                </div>
              </div>
            ` : ''}

            ${banners.length > 1 ? `
              <div class="hero-switcher" id="hero-switcher" role="tablist" aria-label="เลือกดูแบนเนอร์รายวิชา">
                ${banners.map((b, i) => `
                  <button type="button" class="hero-tab ${i === state.slideIndex ? 'active' : ''}" data-dot="${i}" role="tab" aria-selected="${i === state.slideIndex ? 'true' : 'false'}">
                    <span class="hero-tab-num num">0${i + 1}</span>
                    <span class="hero-tab-label">${esc((b.badge || b.title || `สไลด์ ${i + 1}`).replace(/^วิชา/, ''))}</span>
                    <span class="hero-tab-bar" aria-hidden="true"><span class="hero-tab-fill"></span></span>
                  </button>
                `).join('')}
              </div>
            ` : ''}
          `;
        })() : `<div class="empty-box" style="margin:24px;">ยังไม่มีแบนเนอร์ กรุณาเพิ่มแบนเนอร์ในหน้าหลังบ้าน</div>`}
      </section>

      <!-- 2. FOUR BENTO SUMMARY / FEATURE CARDS -->
      <section class="kpi-grid" aria-label="สรุปข้อมูลสำคัญ">
        <a href="${isAdmin ? '#students' : '#attendance'}" class="kpi-card">
          <div class="kpi-top">
            <div class="kpi-icon c-pri">${ic('users', 'ic-lg')}</div>
            <span class="kpi-go">${ic('chev-r', 'ic-sm')}</span>
          </div>
          <div>
            <div class="kpi-label">นักเรียนทั้งหมด</div>
            <div class="kpi-val num">${fmtNum(stats.studentsCount)}<span>คน</span></div>
            <div class="kpi-sub">${isAdmin ? 'จัดการรายชื่อ 13 ห้อง (เพิ่ม/ลบได้)' : 'สแกนหน้าเช็คชื่อ 13 ห้อง'}</div>
          </div>
        </a>

        <a href="#courses" class="kpi-card">
          <div class="kpi-top">
            <div class="kpi-icon c-sky">${ic('list', 'ic-lg')}</div>
            <span class="kpi-go">${ic('chev-r', 'ic-sm')}</span>
          </div>
          <div>
            <div class="kpi-label">รายวิชา</div>
            <div class="kpi-val num">${fmtNum(stats.coursesCount)}<span>วิชา</span></div>
            <div class="kpi-sub">ดูรายวิชาและคำอธิบาย</div>
          </div>
        </a>

        <a href="#lessons" class="kpi-card">
          <div class="kpi-top">
            <div class="kpi-icon c-ind">${ic('book', 'ic-lg')}</div>
            <span class="kpi-go">${ic('chev-r', 'ic-sm')}</span>
          </div>
          <div>
            <div class="kpi-label">เนื้อหา</div>
            <div class="kpi-val num">${fmtNum(stats.lessonsCount)}<span>หัวข้อ</span></div>
            <div class="kpi-sub">สไลด์ในแต่ละรายวิชา</div>
          </div>
        </a>

        <a href="#contact" class="kpi-card">
          <div class="kpi-top">
            <div class="kpi-icon c-amb">${ic('phone', 'ic-lg')}</div>
            <span class="kpi-go">${ic('chev-r', 'ic-sm')}</span>
          </div>
          <div>
            <div class="kpi-label">ช่องทางการติดต่อ</div>
            <div class="contact-tags">
              ${s.contact_line ? `<span class="ctag">LINE</span>` : ''}
              ${s.contact_facebook ? `<span class="ctag">Facebook</span>` : ''}
              ${s.contact_email ? `<span class="ctag">Email</span>` : ''}
              ${s.contact_phone ? `<span class="ctag">โทร</span>` : ''}
            </div>
            <div class="kpi-sub">${esc(s.contact_line || s.contact_email || 'ส่งข้อความถึงคุณครู')}</div>
          </div>
        </a>
      </section>

      <!-- 3. CONTINUOUS SCROLLING MARQUEE ANNOUNCEMENT BAR -->
      ${(() => {
        const items = announcements.length
          ? (announcements.length === 1 ? [announcements[0], announcements[0]] : announcements)
          : [];
        const totalChars = items.reduce((sum, a) => sum + (a.title || '').length + 12, 0);
        const durSec = Math.max(18, Math.min(40, Math.round(totalChars * 0.21)));
        const renderGroup = (ariaHidden = false) => `
          <div class="announce-ticker-group" ${ariaHidden ? 'aria-hidden="true"' : ''}>
            ${items.map((a) => `
              <button type="button" class="announce-item" data-ann-id="${esc(a.id)}" ${ariaHidden ? 'tabindex="-1"' : ''} title="คลิกเพื่ออ่านประกาศฉบับเต็ม">
                <span class="announce-tag-mini">${esc(a.tag || 'ประกาศ')}</span>
                <span>${esc(a.title)}</span>
                <span class="announce-date">${fmtDate(a.created_at)}</span>
              </button>
              <span class="announce-star" aria-hidden="true">✦</span>
            `).join('')}
          </div>
        `;
        return `
          <section class="announce-bar" id="announce-bar" aria-label="ป้ายประกาศเลื่อนอัตโนมัติ">
            <div class="announce-pill">
              <span class="live-dot"></span>
              ${ic('megaphone', 'ic-sm')}
              <span>ประกาศ</span>
            </div>
            <div class="announce-sep" aria-hidden="true"></div>
            ${items.length ? `
              <div class="announce-ticker" style="--ticker-dur:${durSec}s;">
                <div class="announce-ticker-track">
                  ${renderGroup(false)}
                  ${renderGroup(true)}
                </div>
              </div>
              <div class="announce-nav">
                <button type="button" class="icon-btn" id="ann-all" title="ดูประกาศทั้งหมด" aria-label="ดูประกาศทั้งหมด">${ic('list', 'ic-sm')}</button>
              </div>
            ` : `
              <div class="flex1 muted sm" style="padding:0 10px;">ยังไม่มีประกาศในขณะนี้</div>
            `}
          </section>
        `;
      })()}

      <!-- 4. PINNED SLIDES / TOPICS (Shown only when teacher pins items) -->
      ${pinnedLessons.length ? `
        <section class="stack-sm" style="margin-top:4px;">
          <div class="sec-head">
            <div>
              <h2>
                <span style="color:var(--warn);display:inline-flex;">${ic('thumbtack')}</span> ปักหมุด (${pinnedLessons.length})
              </h2>
            </div>
            <a href="#lessons" class="btn sm soft">ดูทั้งหมด ${ic('arrow', 'ic-sm')}</a>
          </div>
          <div class="grid-2">
            ${pinnedLessons.map((l) => renderTopicCard(l, true)).join('')}
          </div>
        </section>
      ` : ''}

      <!-- 5. SUBJECTS ONLY (Sub-topics live cleanly inside each subject) -->
      <section class="stack-sm" style="margin-top:4px;">
        <div class="sec-head">
          <div>
            <h2>รายวิชา</h2>
            <p>คลิกที่รายวิชาเพื่อดูหัวข้อและสไลด์การสอน</p>
          </div>
          <a href="#courses" class="btn sm soft">ดูทั้งหมด ${ic('arrow', 'ic-sm')}</a>
        </div>
        <div class="grid-3">
          ${courses.map(renderCourseCard).join('')}
        </div>
      </section>

      <!-- 6. UPCOMING SCHEDULES / DEADLINES & EXAM COUNTDOWN -->
      ${schedules.length ? `
        <section class="stack-sm" style="margin-top:4px;" aria-label="กำหนดการและวันสอบ">
          <div class="sec-head">
            <div>
              <h2 style="display:flex;align-items:center;gap:8px;">
                <span style="color:var(--pri);display:inline-flex;">${ic('calendar')}</span> กำหนดการและวันสอบ
              </h2>
              <p>ติดตามกำหนดส่งงาน สอบเก็บคะแนน และกิจกรรมรายวิชาที่ใกล้จะถึง</p>
            </div>
            ${isAdmin ? `<button type="button" class="btn sm soft" id="btn-home-add-sched">${ic('plus', 'ic-sm')} จัดการกำหนดการ</button>` : ''}
          </div>
          <div class="schedule-grid">
            ${schedules.slice(0, 6).map((sc) => {
              const c = getCourseById(sc.course_id);
              const meta = sc._meta;
              return `
                <article class="schedule-card ${sc.link_url ? 'clickable' : ''}"
                         ${sc.link_url ? `data-sched-link="${esc(sc.link_url)}" role="button" tabindex="0"` : ''}>
                  <div class="sched-date">
                    <span class="day num">${esc(meta.day)}</span>
                    <span class="mon">${esc(meta.mon)}</span>
                  </div>
                  <div class="schedule-body">
                    <div class="row-wrap" style="gap:6px;">
                      <span class="countdown-pill ${meta.cls}">${ic('clock', 'ic-sm')} ${esc(meta.label)}</span>
                      <span class="badge">${esc(sc.category || 'ส่งงาน')}</span>
                    </div>
                    <div class="schedule-title">${esc(sc.title)}</div>
                    ${c ? `<span class="badge pri" style="width:fit-content;">${esc(c.title)}</span>` : ''}
                    ${sc.note ? `<div class="schedule-note">${esc(sc.note)}</div>` : ''}
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}
    </div>
  `;

  // Teacher Quickbar actions
  root.querySelector('#qb-banner')?.addEventListener('click', () => openBannerModal(null));
  root.querySelector('#qb-lesson')?.addEventListener('click', () => openLessonFormModal(null));
  root.querySelector('#qb-schedule')?.addEventListener('click', () => openScheduleFormModal(null));
  root.querySelector('#qb-course')?.addEventListener('click', () => openCourseModal(null));
  root.querySelector('#qb-ann')?.addEventListener('click', () => openAnnFormModal(null));
  root.querySelector('#btn-home-add-sched')?.addEventListener('click', () => { state.adminTab = 'schedules'; window.location.hash = '#admin'; });
  root.querySelectorAll('[data-sched-link]').forEach((card) => {
    const go = () => navigateLink(card.dataset.schedLink, /^https?:\/\//i.test(card.dataset.schedLink || ''));
    card.addEventListener('click', go);
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  // Always-Playing Horizontal Auto-Sliding Hero Carousel + Zero-Lag Viewport-Aware Background Switcher
  const SLIDE_MS = 10500;
  const REEL_MS = 650;
  const stage = root.querySelector('#hero-stage');
  const track = root.querySelector('#hero-track');
  let heroInView = true;

  if (stage && typeof IntersectionObserver === 'function') {
    if (heroObserver) heroObserver.disconnect();
    heroObserver = new IntersectionObserver((entries) => {
      heroInView = Boolean(entries[0]?.isIntersecting);
    }, { threshold: 0.05 });
    heroObserver.observe(stage);
  }

  const preloadSlideReels = (slideEl) => {
    const key = slideEl?.dataset?.kkey;
    const kp = key ? KINETIC_HERO_PRESETS[key] : null;
    if (kp?.reels?.length) preloadHeroBgList(kp.reels);
  };

  const advanceBg = (slideEl, forceIdx = null) => {
    const key = slideEl?.dataset?.kkey;
    const kp = key ? KINETIC_HERO_PRESETS[key] : null;
    const reels = kp?.reels || [];
    if (reels.length < 2) return;
    const bgImg = slideEl.querySelector('.khero-bg');
    if (!bgImg) return;
    const cur = Number(slideEl.dataset.reelIdx || 0);
    if (forceIdx !== null) {
      const next = (forceIdx + reels.length) % reels.length;
      slideEl.dataset.reelIdx = String(next);
      if (bgImg.getAttribute('src') !== reels[next]) bgImg.src = reels[next];
      return;
    }
    for (let step = 1; step < reels.length; step += 1) {
      const candidate = (cur + step) % reels.length;
      const url = reels[candidate];
      const cached = heroBgPreloadCache.get(url);
      if (heroBgReadyUrls.has(url) || (cached && cached.complete && cached.naturalWidth > 0)) {
        slideEl.dataset.reelIdx = String(candidate);
        bgImg.src = url;
        return;
      }
    }
  };

  const startReelLoop = () => {
    if (reelTimer) { clearInterval(reelTimer); reelTimer = null; }
    const kSlides = Array.from(stage?.querySelectorAll('.hero-slide.khero') || []);
    if (!kSlides.length) return;
    const activeSlide = stage?.querySelector('.hero-slide.khero.active') || kSlides[0];
    setTimeout(() => preloadSlideReels(activeSlide), 140);
    reelTimer = setInterval(() => {
      if (document.hidden || !heroInView) return;
      const curSlide = stage?.querySelector('.hero-slide.khero.active');
      if (curSlide) advanceBg(curSlide);
    }, REEL_MS);
  };

  const setSlide = (next) => {
    if (!banners.length) return;
    state.slideIndex = (next + banners.length) % banners.length;
    const activeB = banners[state.slideIndex];
    if (track) track.style.transform = `translate3d(-${state.slideIndex * 100}%, 0, 0)`;
    stage.querySelectorAll('.hero-slide').forEach((el, i) => {
      const isAct = i === state.slideIndex;
      el.classList.toggle('active', isAct);
      el.tabIndex = isAct ? 0 : -1;
      if (isAct && el.classList.contains('khero')) {
        preloadSlideReels(el);
        advanceBg(el, 0);
      }
    });
    startReelLoop();
    stage.querySelectorAll('[data-dot]').forEach((el, i) => {
      const isAct = i === state.slideIndex;
      el.classList.toggle('active', isAct);
      el.setAttribute('aria-selected', isAct ? 'true' : 'false');
      const fill = el.querySelector('.hero-tab-fill');
      if (fill) {
        fill.style.animation = 'none';
        if (isAct) {
          void fill.offsetWidth;
          fill.style.animation = '';
        }
      }
    });
    const fb = stage.querySelector('#hero-footer-badge');
    const ft = stage.querySelector('#hero-footer-title');
    const fc = stage.querySelector('#hero-footer-cta-txt');
    const fcnt = stage.querySelector('#hero-slide-count');
    if (fb) fb.textContent = activeB.badge || 'แบนเนอร์';
    if (ft) ft.textContent = activeB.title || '';
    if (fc) fc.textContent = activeB.cta_label || 'กดไปต่อ';
    if (fcnt) fcnt.textContent = `${state.slideIndex + 1}/${banners.length}`;
  };

  const openCurrentSlide = () => {
    const activeB = banners[state.slideIndex];
    if (activeB) navigateLink(activeB.link_url || '#courses', Boolean(activeB.open_new_tab));
  };
  root.querySelector('#hero-footer-go')?.addEventListener('click', openCurrentSlide);
  root.querySelector('#hero-footer-cta')?.addEventListener('click', openCurrentSlide);

  if (banners.length > 1) {
    const startAuto = () => {
      if (slideTimer) { clearInterval(slideTimer); slideTimer = null; }
      slideTimer = setInterval(() => {
        if (!document.hidden && heroInView) setSlide(state.slideIndex + 1);
      }, SLIDE_MS);
    };
    const goManual = (next) => {
      setSlide(next);
      startAuto();
    };

    root.querySelector('#hero-prev')?.addEventListener('click', (e) => { e.stopPropagation(); goManual(state.slideIndex - 1); });
    root.querySelector('#hero-next')?.addEventListener('click', (e) => { e.stopPropagation(); goManual(state.slideIndex + 1); });
    root.querySelector('#hero-float-prev')?.addEventListener('click', (e) => { e.stopPropagation(); goManual(state.slideIndex - 1); });
    root.querySelector('#hero-float-next')?.addEventListener('click', (e) => { e.stopPropagation(); goManual(state.slideIndex + 1); });
    root.querySelectorAll('[data-dot]').forEach((d) => d.addEventListener('click', (e) => { e.stopPropagation(); goManual(Number(d.dataset.dot)); }));

    startAuto();
    startReelLoop();

    let touchX = 0;
    stage.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 42) goManual(state.slideIndex + (dx < 0 ? 1 : -1));
    }, { passive: true });
  } else {
    startReelLoop();
  }

  root.querySelectorAll('.hero-slide').forEach((el) => {
    const go = () => navigateLink(el.dataset.link, el.dataset.newTab === '1');
    el.addEventListener('click', go);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  // Interactive topic pills inside hero slides
  root.querySelectorAll('.khero-topic-chip[data-hero-lesson]').forEach((chip) => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetId = chip.dataset.heroLesson;
      const found = (state.data.lessons || []).find((x) => String(x.id) === String(targetId));
      if (found) openLessonModal(found);
      else navigateLink('#lessons', false);
    });
  });

  // Continuous Scrolling Announcement Ticker Interactions
  root.querySelectorAll('[data-ann-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = announcements.find((a) => String(a.id) === String(btn.dataset.annId));
      if (found) openAnnouncementModal(found);
    });
  });
  root.querySelector('#ann-all')?.addEventListener('click', () => {
    openModal(`ประกาศทั้งหมด (${announcements.length})`, `
      <div class="stack-sm">
        ${announcements.map((a) => `
          <div class="st-row clickable" data-open-ann-item="${esc(a.id)}" role="button" tabindex="0">
            <div class="flex1">
              <div class="row-wrap" style="gap:6px;margin-bottom:4px;">
                <span class="badge pri">${esc(a.tag || 'ประกาศ')}</span>
                <span class="muted sm">${fmtDate(a.created_at)}</span>
              </div>
              <div style="font-weight:700;color:var(--ink);">${esc(a.title)}</div>
              ${a.body ? `<div class="muted sm" style="margin-top:3px;">${esc(a.body)}</div>` : ''}
            </div>
            <span class="btn xs soft">อ่าน ${ic('arrow', 'ic-sm')}</span>
          </div>
        `).join('')}
      </div>
    `, {
      onMount: (m) => {
        m.querySelectorAll('[data-open-ann-item]').forEach((row) => {
          row.addEventListener('click', () => {
            const found = announcements.find((x) => String(x.id) === String(row.dataset.openAnnItem));
            if (found) openAnnouncementModal(found);
          });
        });
      },
    });
  });

  bindCourseLessonClicks(root);
}

/* ───────────────────────── COURSES & LESSONS ───────────────────────── */
function countLessonsForCourse(courseId) {
  return state.data.lessons.filter((l) => l.is_published !== false && String(l.course_id) === String(courseId)).length;
}
function getCourseById(courseId) {
  return state.data.courses.find((c) => String(c.id) === String(courseId));
}

function renderTopicCard(l, showCourseBadge = false) {
  const c = getCourseById(l.course_id);
  const isNew = isRecentLesson(l);
  const hasMedia = Boolean(l.slide_url || l.video_url || l.worksheet_url || l.quiz_url || l.resource_url);
  return `
    <article class="pin-banner-card" data-open-lesson="${esc(l.id)}" role="button" tabindex="0">
      ${l.image_url ? `
        <div class="course-cover has-image">
          <img src="${esc(l.image_url)}" alt="${esc(l.title)}" loading="lazy" />
        </div>
      ` : `
        <div class="pin-thumb no-img bg-pastel">
          ${l.is_pinned ? `<span class="badge warn">${ic('thumbtack', 'ic-sm')} ปักหมุด</span>` : ''}
          ${isNew ? `<span class="badge new-tag">NEW</span>` : ''}
          ${l.slide_url ? `<span class="badge ok">${ic('slides', 'ic-sm')} มีสไลด์</span>` : ''}
        </div>
      `}
      <div class="pin-body">
        ${(l.is_pinned || isNew || l.slide_url || l.video_url || l.worksheet_url || l.quiz_url || (showCourseBadge && c)) ? `
          <div class="row-wrap" style="gap:6px;">
            ${isNew ? `<span class="badge new-tag">NEW</span>` : ''}
            ${l.is_pinned ? `<span class="badge warn">${ic('thumbtack', 'ic-sm')} ปักหมุด</span>` : ''}
            ${l.slide_url ? `<span class="badge ok">${ic('slides', 'ic-sm')} สไลด์</span>` : ''}
            ${l.video_url ? `<span class="badge">${ic('video', 'ic-sm')} วิดีโอ</span>` : ''}
            ${l.worksheet_url ? `<span class="badge">${ic('file', 'ic-sm')} ใบงาน</span>` : ''}
            ${l.quiz_url ? `<span class="badge">${ic('quiz', 'ic-sm')} แบบทดสอบ</span>` : ''}
            ${showCourseBadge && c ? `<span class="badge pri">${esc(c.title)}</span>` : ''}
          </div>
        ` : ''}
        <h3 style="font-size:16px;line-height:1.38;">${esc(l.title)}</h3>
        ${l.summary ? `<p class="muted sm">${esc(l.summary)}</p>` : ''}
        <div class="row-between" style="padding-top:6px;margin-top:auto;">
          <span class="muted sm">${hasMedia ? 'สื่อการสอนพร้อมเปิดดู' : 'พื้นที่สไลด์'}</span>
          <span class="btn xs soft">${l.slide_url ? 'เปิดสไลด์' : 'เปิดหัวข้อ'} ${ic('arrow', 'ic-sm')}</span>
        </div>
      </div>
    </article>
  `;
}

function renderCourseCard(c) {
  const hasExt = Boolean(c.link_url);
  const cnt = countLessonsForCourse(c.id);
  const hasAtt = ['cs_civic', 'cs_social', 'cs_history'].includes(c.id);
  return `
    <article class="course-card clickable"
             data-open-course="${esc(c.id)}"
             data-course-url="${esc(c.link_url || '')}"
             data-course-newtab="${c.open_new_tab ? '1' : '0'}"
             role="button" tabindex="0">
      ${c.image_url ? `
        <div class="course-cover has-image">
          <img src="${esc(c.image_url)}" alt="${esc(c.title)}" loading="lazy" />
        </div>
      ` : `
        <div class="course-cover bg-${esc(c.theme || 'mist')}">
          <div class="row-between">
            <span class="course-chip">${esc(c.code || c.category || 'รายวิชา')}</span>
            ${c.level ? `<span class="course-chip">${esc(c.level)}</span>` : ''}
          </div>
          <div style="font-size:12px;font-weight:600;opacity:.92;">${esc(c.category || 'ทั่วไป')}</div>
        </div>
      `}
      <div class="course-body">
        ${(c.code || c.level) ? `
          <div class="row-wrap" style="gap:6px;">
            ${c.code ? `<span class="badge pri">${esc(c.code)}</span>` : ''}
            ${c.level ? `<span class="badge">${esc(c.level)}</span>` : ''}
          </div>
        ` : ''}
        <h3 class="course-title">${esc(c.title)}</h3>
        ${c.description ? `<p class="course-desc">${esc(c.description)}</p>` : ''}
        <div class="course-foot" style="margin-top:auto;">
          <span class="muted sm row" style="gap:5px;">${ic('book', 'ic-sm')} ${cnt} หัวข้อ</span>
          <div class="course-foot-acts">
            ${hasAtt ? `<a href="#attendance?course=${encodeURIComponent(c.id)}" class="btn sm soft course-att-btn" data-att-quick title="สแกนหน้าเช็คชื่อวิชานี้">${ic('scan', 'ic-sm')} เช็คชื่อ</a>` : ''}
            <span class="btn sm primary">
              ${hasExt ? 'เข้าสู่ห้องเรียน' : 'เข้าสู่วิชา'}
              ${ic(hasExt ? 'ext' : 'arrow', 'ic-sm')}
            </span>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderCourses(root) {
  const isAdmin = state.user?.role === 'admin';
  const all = state.data.courses
    .filter((c) => c.is_active !== false)
    .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  const cats = ['ทั้งหมด', ...new Set(all.map((c) => c.category || 'ทั่วไป'))];
  const q = state.courseSearch.trim().toLowerCase();
  const list = all.filter((c) => {
    if (state.courseFilter !== 'ทั้งหมด' && (c.category || 'ทั่วไป') !== state.courseFilter) return false;
    if (q && !`${c.code} ${c.title} ${c.description} ${c.level}`.toLowerCase().includes(q)) return false;
    return true;
  });

  root.innerHTML = `
    <div class="stack">
      <div class="row-between">
        <div>
          <h1 style="font-size:25px;font-weight:800;">รายวิชา</h1>
          <p class="muted" style="margin-top:3px;">คลิกที่รายวิชาเพื่อดูหัวข้อย่อยและสไลด์การสอน</p>
        </div>
        <div class="row-wrap">
          <label class="input-icon" style="width:240px;max-width:100%;">
            ${ic('search')}
            <input id="course-search" type="search" value="${esc(state.courseSearch)}" placeholder="ค้นหารายวิชา..." />
          </label>
          ${isAdmin ? `<button type="button" class="btn sm primary" id="btn-quick-course">${ic('plus', 'ic-sm')} เพิ่มรายวิชา</button>` : ''}
        </div>
      </div>

      ${cats.length > 2 ? `
        <div class="chips">
          ${cats.map((cat) => `<button type="button" class="${state.courseFilter === cat ? 'on' : ''}" data-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}
        </div>
      ` : ''}

      ${list.length ? `<div class="grid-3">${list.map(renderCourseCard).join('')}</div>` : `<div class="empty-box">ไม่พบรายวิชาที่ตรงกับคำค้นหา</div>`}
    </div>
  `;

  root.querySelector('#btn-quick-course')?.addEventListener('click', () => openCourseModal(null));
  root.querySelector('#course-search').addEventListener('input', (e) => {
    state.courseSearch = e.target.value;
    renderCourses(root);
    const inp = root.querySelector('#course-search');
    inp.focus();
    inp.setSelectionRange(inp.value.length, inp.value.length);
  });
  root.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { state.courseFilter = b.dataset.cat; renderCourses(root); }));
  bindCourseLessonClicks(root);
}

function renderLessons(root) {
  const isAdmin = state.user?.role === 'admin';
  const courses = state.data.courses
    .filter((c) => c.is_active !== false)
    .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  const activeCourse = state.lessonCourseFilter ? getCourseById(state.lessonCourseFilter) : null;
  const all = state.data.lessons
    .filter((l) => l.is_published !== false)
    .sort((a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0) || (Number(b.created_at) || 0) - (Number(a.created_at) || 0));

  const courseScoped = state.lessonCourseFilter
    ? all.filter((l) => String(l.course_id) === String(state.lessonCourseFilter))
    : all;

  const q = state.lessonSearch.trim().toLowerCase();
  const list = courseScoped.filter((l) => {
    if (state.lessonPinnedOnly && !l.is_pinned) return false;
    const c = getCourseById(l.course_id);
    if (q && !`${l.title} ${l.summary} ${l.content} ${c?.title || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const pinnedInScope = courseScoped.filter((x) => x.is_pinned).length;

  root.innerHTML = `
    <div class="stack">
      <div class="row-between">
        <div>
          ${activeCourse ? `
            <div style="margin-bottom:8px;">
              <a href="#courses" class="btn xs soft">${ic('chev-l', 'ic-sm')} กลับไปหน้ารายวิชา</a>
            </div>
          ` : ''}
          <h1 style="font-size:25px;font-weight:800;">${activeCourse ? esc(activeCourse.title) : 'หัวข้อและสไลด์การสอน'}</h1>
          <p class="muted" style="margin-top:3px;">
            ${activeCourse ? `หัวข้อในรายวิชานี้ (${courseScoped.length} หัวข้อ) · คลิกที่หัวข้อเพื่อเปิดสไลด์` : 'เลือกวิชาหรือคลิกที่หัวข้อเพื่อเปิดสไลด์การสอน'}
          </p>
        </div>
        <div class="row-wrap">
          <label class="input-icon" style="width:220px;max-width:100%;">
            ${ic('search')}
            <input id="lesson-search" type="search" value="${esc(state.lessonSearch)}" placeholder="ค้นหาหัวข้อ..." />
          </label>
          ${isAdmin ? `<button type="button" class="btn sm primary" id="btn-quick-lesson">${ic('plus', 'ic-sm')} เพิ่มหัวข้อ / สไลด์</button>` : ''}
        </div>
      </div>

      <div class="chips">
        <button type="button" class="${!state.lessonCourseFilter ? 'on' : ''}" data-course-chip="">ทุกรายวิชา (${all.length})</button>
        ${courses.map((c) => `
          <button type="button" class="${String(state.lessonCourseFilter) === String(c.id) ? 'on' : ''}" data-course-chip="${esc(c.id)}">
            ${esc(c.title)} (${countLessonsForCourse(c.id)})
          </button>
        `).join('')}
        ${pinnedInScope > 0 ? `
          <button type="button" class="${state.lessonPinnedOnly ? 'on' : ''}" id="flt-ls-pin">📌 ปักหมุด (${pinnedInScope})</button>
        ` : ''}
      </div>

      ${list.length ? `<div class="grid-2">${list.map((l) => renderTopicCard(l, !activeCourse)).join('')}</div>` : `<div class="empty-box">ยังไม่มีหัวข้อในรายวิชานี้</div>`}
    </div>
  `;

  root.querySelector('#btn-quick-lesson')?.addEventListener('click', () => openLessonFormModal(null));
  root.querySelector('#flt-ls-pin')?.addEventListener('click', () => { state.lessonPinnedOnly = !state.lessonPinnedOnly; renderLessons(root); });
  root.querySelectorAll('[data-course-chip]').forEach((b) => b.addEventListener('click', () => {
    state.lessonCourseFilter = b.dataset.courseChip;
    state.lessonPinnedOnly = false;
    window.location.hash = state.lessonCourseFilter ? `#lessons?course=${encodeURIComponent(state.lessonCourseFilter)}` : '#lessons';
  }));
  root.querySelector('#lesson-search').addEventListener('input', (e) => {
    state.lessonSearch = e.target.value;
    renderLessons(root);
    const inp = root.querySelector('#lesson-search');
    inp.focus();
    inp.setSelectionRange(inp.value.length, inp.value.length);
  });
  bindCourseLessonClicks(root);
}

function bindCourseLessonClicks(root) {
  root.querySelectorAll('[data-open-course]').forEach((el) => {
    const open = () => {
      if (el.dataset.courseUrl) {
        navigateLink(el.dataset.courseUrl, el.dataset.courseNewtab === '1');
      } else {
        state.lessonCourseFilter = el.dataset.openCourse;
        state.lessonPinnedOnly = false;
        window.location.hash = `#lessons?course=${encodeURIComponent(el.dataset.openCourse)}`;
      }
    };
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-att-quick]')) return;
      open();
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
  root.querySelectorAll('[data-open-lesson]').forEach((card) => {
    const open = () => {
      const l = state.data.lessons.find((x) => String(x.id) === String(card.dataset.openLesson));
      if (l) openLessonModal(l);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
}

function getTopicShareUrl(l) {
  const u = new URL(window.location.href.split('#')[0]);
  if (state.gasUrl) u.searchParams.set('api', state.gasUrl);
  const hashParams = new URLSearchParams();
  if (l.course_id) hashParams.set('course', l.course_id);
  hashParams.set('lesson', l.id);
  return `${u.toString()}#lessons?${hashParams.toString()}`;
}

function openLessonModal(l) {
  const c = getCourseById(l.course_id);
  const isAdmin = state.user?.role === 'admin';
  const isNew = isRecentLesson(l);
  const slideEmbed = getEmbedUrl(l.slide_url);
  const videoEmbed = getEmbedUrl(l.video_url);
  const initialMode = slideEmbed ? 'slide' : (videoEmbed ? 'video' : '');
  const initialEmbed = initialMode === 'slide' ? slideEmbed : videoEmbed;
  const initialRaw = initialMode === 'slide' ? l.slide_url : l.video_url;
  const topicUrl = getTopicShareUrl(l);

  const attachments = [];
  if (l.video_url) {
    attachments.push({ kind: 'video', icon: 'video', title: 'คลิปวิดีโอประกอบการสอน', sub: 'YouTube / วิดีโอการเรียนรู้', url: sanitizeUrl(l.video_url) });
  }
  if (l.worksheet_url) {
    attachments.push({ kind: 'sheet', icon: 'file', title: 'ใบงาน / เอกสารประกอบ', sub: 'เปิดดูหรือดาวน์โหลดใบงาน PDF', url: sanitizeUrl(l.worksheet_url) });
  }
  if (l.quiz_url) {
    attachments.push({ kind: 'quiz', icon: 'quiz', title: 'แบบทดสอบ / ควิซทบทวน', sub: 'Google Forms · Quizizz · Kahoot', url: sanitizeUrl(l.quiz_url) });
  }
  if (l.resource_url) {
    attachments.push({ kind: 'extra', icon: 'ext', title: l.resource_label || 'เอกสาร / ลิงก์เพิ่มเติม', sub: 'ลิงก์เรียนรู้เพิ่มเติมจากคุณครู', url: sanitizeUrl(l.resource_url) });
  }

  openModal(l.title, `
    <div class="stack-sm">
      <div class="row-between">
        <div class="row-wrap" style="gap:7px;">
          ${isNew ? `<span class="badge new-tag">NEW</span>` : ''}
          ${l.is_pinned ? `<span class="badge warn">${ic('thumbtack', 'ic-sm')} ปักหมุด</span>` : ''}
          ${c ? `<span class="badge pri">${esc(c.title)}</span>` : ''}
          ${l.duration ? `<span class="badge">${ic('clock', 'ic-sm')} ${esc(l.duration)}</span>` : ''}
        </div>
        <div class="row-wrap" style="gap:6px;">
          <button type="button" class="btn xs soft" id="btn-topic-qr" title="แสดง QR Code เปิดหัวข้อนี้โดยตรง">${ic('qr', 'ic-sm')} QR หัวข้อนี้</button>
          <button type="button" class="btn xs" id="btn-topic-copy" title="คัดลอกลิงก์หัวข้อนี้">${ic('copy', 'ic-sm')} คัดลอกลิงก์</button>
          ${isAdmin ? `<button type="button" class="btn xs primary" id="btn-edit-this-lesson">${ic('slides', 'ic-sm')} ${initialEmbed ? 'แก้ไขสไลด์ / สื่อ' : '+ ใส่ลิงก์สไลด์'}</button>` : ''}
        </div>
      </div>

      ${initialEmbed ? `
        <div class="slide-stage" id="lesson-slide-stage">
          <div class="fs-hud">
            <span class="fs-hud-title">${esc(l.title)}</span>
            <div class="row" style="gap:7px;flex:none;">
              <button type="button" class="btn xs" id="btn-fs-qr" style="background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.22);">${ic('qr', 'ic-sm')} QR หัวข้อนี้</button>
              <button type="button" class="btn xs primary" id="btn-fs-exit">${ic('minimize', 'ic-sm')} ออกจากเต็มจอ (ESC)</button>
            </div>
          </div>

          <div class="slide-stage-bar">
            ${(slideEmbed && videoEmbed) ? `
              <div class="media-tabs" role="tablist">
                <button type="button" class="media-tab active" data-media-tab="slide">${ic('slides', 'ic-sm')} สไลด์การสอน</button>
                <button type="button" class="media-tab" data-media-tab="video">${ic('video', 'ic-sm')} คลิปวิดีโอ</button>
              </div>
            ` : `
              <span class="sm" style="font-weight:700;color:var(--pri-deep);display:inline-flex;align-items:center;gap:6px;">
                ${ic(initialMode === 'video' ? 'video' : 'slides', 'ic-sm')} ${initialMode === 'video' ? 'คลิปวิดีโอประกอบการสอน' : 'สไลด์ประกอบการสอน'}
              </span>
            `}
            <div class="slide-stage-actions">
              <button type="button" class="btn xs primary" id="btn-slide-fs">${ic('maximize', 'ic-sm')} นำเสนอเต็มจอ</button>
              <a href="${esc(sanitizeUrl(initialRaw))}" target="_blank" rel="noopener noreferrer" class="btn xs" id="btn-slide-ext">
                เปิดแท็บใหม่ ${ic('ext', 'ic-sm')}
              </a>
            </div>
          </div>

          <div class="slide-frame-wrap">
            <iframe id="lesson-media-iframe" src="${esc(initialEmbed)}" title="${esc(l.title)}" loading="lazy" allowfullscreen allow="autoplay; fullscreen"></iframe>
          </div>
        </div>
      ` : `
        ${l.image_url ? `<img class="lesson-hero-img" src="${esc(l.image_url)}" alt="${esc(l.title)}" />` : ''}
        <div class="slide-empty-slot">
          <div class="kpi-icon c-pri" style="width:44px;height:44px;border-radius:14px;">${ic('slides', 'ic-lg')}</div>
          <div style="font-weight:700;color:var(--ink);">พื้นที่สำหรับสไลด์การสอน</div>
          ${isAdmin ? `
            <p class="muted sm">วางลิงก์ Google Slides, Canva, YouTube, ใบงาน PDF หรือแบบทดสอบ เพื่อแสดงในหัวข้อนี้</p>
            <button type="button" class="btn sm primary" id="btn-add-slide-slot">${ic('plus', 'ic-sm')} ใส่ลิงก์สไลด์ / สื่อตอนนี้</button>
          ` : `
            <p class="muted sm">ยังไม่ได้แนบสไลด์สำหรับหัวข้อนี้</p>
          `}
        </div>
      `}

      ${l.summary ? `<p style="font-weight:600;color:var(--ink);">${esc(l.summary)}</p>` : ''}
      ${l.content ? `<div class="lesson-prose">${esc(l.content)}</div>` : ''}

      ${attachments.length ? `
        <div class="stack-sm" style="gap:7px;padding-top:4px;">
          <span class="muted sm" style="font-weight:700;">สื่อการเรียนรู้และลิงก์ประกอบ (${attachments.length})</span>
          <div class="resource-strip">
            ${attachments.map((att) => `
              <a href="${esc(att.url)}" target="_blank" rel="noopener noreferrer" class="resource-pill kind-${att.kind}">
                <span class="resource-pill-ic">${ic(att.icon, 'ic-sm')}</span>
                <span class="resource-pill-meta">
                  <b>${esc(att.title)}</b>
                  <small>${esc(att.sub)}</small>
                </span>
                ${ic('ext', 'ic-sm')}
              </a>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `, {
    large: true,
    onMount: (m) => {
      const openEdit = () => {
        closeModal();
        openLessonFormModal(l);
      };
      m.querySelector('#btn-edit-this-lesson')?.addEventListener('click', openEdit);
      m.querySelector('#btn-add-slide-slot')?.addEventListener('click', openEdit);

      const openTopicQr = () => {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        openQrModal({
          title: `QR หัวข้อ: ${l.title}`,
          subtitle: 'ให้นักเรียนสแกน QR Code นี้เพื่อเปิดหน้าสไลด์และสื่อของหัวข้อนี้ได้ทันทีบนมือถือ',
          url: topicUrl,
        });
      };
      m.querySelector('#btn-topic-qr')?.addEventListener('click', openTopicQr);
      m.querySelector('#btn-fs-qr')?.addEventListener('click', openTopicQr);

      m.querySelector('#btn-topic-copy')?.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(topicUrl); toast('คัดลอกลิงก์หัวข้อนี้แล้ว!'); }
        catch { toast('คัดลอกไม่สำเร็จ กรุณากดปุ่ม QR หัวข้อนี้แทน', 'err'); }
      });

      // Slide / Video inline tab switcher
      const iframe = m.querySelector('#lesson-media-iframe');
      const extBtn = m.querySelector('#btn-slide-ext');
      m.querySelectorAll('[data-media-tab]').forEach((tab) => {
        tab.addEventListener('click', () => {
          const kind = tab.dataset.mediaTab;
          m.querySelectorAll('[data-media-tab]').forEach((t) => t.classList.toggle('active', t === tab));
          if (iframe) iframe.src = kind === 'video' ? videoEmbed : slideEmbed;
          if (extBtn) extBtn.href = sanitizeUrl(kind === 'video' ? l.video_url : l.slide_url);
        });
      });

      // Classroom Fullscreen Presentation Mode
      const stageEl = m.querySelector('#lesson-slide-stage');
      if (stageEl) {
        const enterFs = () => {
          stageEl.classList.add('is-fullscreen');
          if (stageEl.requestFullscreen) stageEl.requestFullscreen().catch(() => {});
        };
        const exitFs = () => {
          stageEl.classList.remove('is-fullscreen');
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        };
        const onKey = (ev) => {
          if (ev.key === 'Escape' && stageEl.classList.contains('is-fullscreen')) {
            exitFs();
          }
        };
        const onFsChange = () => {
          if (!document.fullscreenElement && stageEl.classList.contains('is-fullscreen')) {
            stageEl.classList.remove('is-fullscreen');
          }
        };
        m.querySelector('#btn-slide-fs')?.addEventListener('click', enterFs);
        m.querySelector('#btn-fs-exit')?.addEventListener('click', exitFs);
        document.addEventListener('keydown', onKey);
        document.addEventListener('fullscreenchange', onFsChange);
        const origCleanup = () => {
          document.removeEventListener('keydown', onKey);
          document.removeEventListener('fullscreenchange', onFsChange);
        };
        m.addEventListener('click', (ev) => {
          if (ev.target === m || ev.target.closest('[data-close-modal]')) origCleanup();
        });
      }
    },
  });
}

function openAnnouncementModal(a) {
  openModal(a.tag || 'ประกาศ', `
    <div class="stack-sm">
      <div class="row-wrap" style="gap:8px;">
        <span class="badge pri">${esc(a.tag || 'ประกาศ')}</span>
        <span class="muted sm">วันที่ ${fmtDate(a.created_at)}</span>
      </div>
      <h4 style="font-size:17.5px;">${esc(a.title)}</h4>
      <div class="lesson-prose">${esc(a.body || a.title)}</div>
      ${a.link_url ? `
        <div class="row" style="justify-content:flex-end;">
          <button type="button" class="btn primary" id="ann-go-link">เปิดลิงก์ที่เกี่ยวข้อง ${ic('arrow', 'ic-sm')}</button>
        </div>
      ` : ''}
    </div>
  `, {
    onMount: (m) => {
      m.querySelector('#ann-go-link')?.addEventListener('click', () => {
        closeModal();
        navigateLink(a.link_url, /^https?:\/\//i.test(a.link_url));
      });
    },
  });
}

/* ───────────────────────── CONTACT VIEW ───────────────────────── */
function renderContact(root) {
  const s = state.data.settings;
  root.innerHTML = `
    <div class="stack">
      <div>
        <h1 style="font-size:25px;font-weight:800;">ช่องทางการติดต่อคุณครู</h1>
        <p class="muted" style="margin-top:3px;">สอบถามเรื่องบทเรียน การส่งงาน หรือส่งข้อความถึงคุณครูได้โดยตรง</p>
      </div>

      <div class="contact-grid">
        <div class="stack-sm">
          <div class="card card-pad stack-sm">
            <div class="row" style="gap:14px;">
              <img src="${esc(s.logo_url || 'assets/banners/teacher-avatar.jpg')}" alt="${esc(s.teacher_name)}"
                   style="width:66px;height:66px;border-radius:18px;object-fit:cover;object-position:50% 14%;border:2px solid rgba(68,131,163,.24);box-shadow:var(--sh-1);flex:none;" />
              <div>
                <h2 style="font-size:18px;">${esc(s.teacher_name)}</h2>
                <p class="muted sm">${esc(s.teacher_role)}</p>
              </div>
            </div>
            <p style="color:var(--ink-2);font-size:14px;">${esc(s.teacher_bio)}</p>
            <div class="row" style="gap:12px;padding:10px;border-radius:14px;background:var(--surface-2);border:1px solid var(--line);">
              <img src="assets/banners/teacher-culture.jpg" alt="บรรยากาศกิจกรรมห้องเรียนสังคมศึกษา"
                   style="width:68px;height:68px;border-radius:12px;object-fit:cover;object-position:50% 24%;flex:none;" />
              <div class="flex1" style="min-width:0;">
                <span class="badge pri" style="margin-bottom:4px;">กิจกรรมกลุ่มสาระฯ สังคมศึกษา</span>
                <div class="muted sm" style="line-height:1.45;">บรรยากาศการเรียนการสอนและกิจกรรมวัฒนธรรมที่เป็นกันเอง สนุก และใกล้ชิดกับนักเรียน</div>
              </div>
            </div>
          </div>

          <div class="stack-sm">
            ${s.contact_line ? `
              <a class="contact-channel" href="${esc(sanitizeUrl(s.contact_line_url, '#contact'))}" ${s.contact_line_url ? 'target="_blank" rel="noopener noreferrer"' : ''}>
                <div class="kpi-icon c-sky" style="width:42px;height:42px;border-radius:13px;">${ic('msg')}</div>
                <div class="flex1"><div class="muted sm">LINE ID / Official</div><b>${esc(s.contact_line)}</b></div>
                ${ic('ext', 'ic-sm')}
              </a>
            ` : ''}
            ${s.contact_facebook ? `
              <a class="contact-channel" href="${esc(sanitizeUrl(s.contact_facebook_url, '#contact'))}" ${s.contact_facebook_url ? 'target="_blank" rel="noopener noreferrer"' : ''}>
                <div class="kpi-icon c-pri" style="width:42px;height:42px;border-radius:13px;">${ic('users')}</div>
                <div class="flex1"><div class="muted sm">Facebook</div><b>${esc(s.contact_facebook)}</b></div>
                ${ic('ext', 'ic-sm')}
              </a>
            ` : ''}
            ${s.contact_email ? `
              <a class="contact-channel" href="mailto:${esc(s.contact_email)}">
                <div class="kpi-icon c-ind" style="width:42px;height:42px;border-radius:13px;">${ic('mail')}</div>
                <div class="flex1"><div class="muted sm">อีเมล</div><b>${esc(s.contact_email)}</b></div>
              </a>
            ` : ''}
            ${s.contact_phone ? `
              <a class="contact-channel" href="tel:${esc(s.contact_phone)}">
                <div class="kpi-icon c-amb" style="width:42px;height:42px;border-radius:13px;">${ic('phone')}</div>
                <div class="flex1"><div class="muted sm">โทรศัพท์</div><b>${esc(s.contact_phone)}</b></div>
              </a>
            ` : ''}
            ${s.contact_office ? `
              <div class="contact-channel">
                <div class="kpi-icon c-pri" style="width:42px;height:42px;border-radius:13px;">${ic('pin')}</div>
                <div class="flex1">
                  <div class="muted sm">ห้องพักครู / สถานที่</div>
                  <b>${esc(s.contact_office)}</b>
                  ${s.contact_hours ? `<div class="muted sm">${esc(s.contact_hours)}</div>` : ''}
                </div>
              </div>
            ` : ''}
          </div>
        </div>

        <form id="contact-form" class="card card-pad stack-sm">
          <h3>ส่งข้อความถึงคุณครู</h3>
          <p class="muted sm">ข้อความจะบันทึกและซิงก์เข้ากล่องข้อความหลังบ้านของคุณครูโดยตรง</p>
          <div class="field">
            <label class="field-label">ชื่อ-นามสกุล *</label>
            <input class="input" name="sender_name" required value="${esc(state.user?.display_name || '')}" placeholder="เช่น ด.ช. สมชาย ใจดี (ม.4/1)" />
          </div>
          <div class="field">
            <label class="field-label">ช่องทางติดต่อกลับ (LINE / อีเมล / โทร)</label>
            <input class="input" name="sender_contact" value="${esc(state.user?.email || '')}" placeholder="เพื่อให้คุณครูติดต่อกลับ" />
          </div>
          <div class="field">
            <label class="field-label">หัวข้อเรื่อง *</label>
            <input class="input" name="subject" required placeholder="เช่น สอบถามเรื่องการส่งงานหน่วยที่ 1" />
          </div>
          <div class="field">
            <label class="field-label">ข้อความ *</label>
            <textarea class="input" name="body" required placeholder="พิมพ์รายละเอียดที่ต้องการสอบถาม..."></textarea>
          </div>
          <button type="submit" class="btn primary lg block">ส่งข้อความถึงคุณครู</button>
        </form>
      </div>
    </div>
  `;

  root.querySelector('#contact-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const msg = {
      id: uid('msg'),
      sender_name: String(fd.get('sender_name') || '').trim(),
      sender_contact: String(fd.get('sender_contact') || '').trim(),
      subject: String(fd.get('subject') || '').trim(),
      body: String(fd.get('body') || '').trim(),
      is_read: false,
      created_at: Date.now(),
    };
    state.data.messages.unshift(msg);
    saveLocal();
    e.target.reset();
    toast('ส่งข้อความถึงคุณครูเรียบร้อยแล้ว!');
    await gasPost('addMessage', msg);
  });
}

/* ───────────────────────── AUTH MODAL ───────────────────────── */
function openAuthModal(defaultTab = 'login') {
  let tab = defaultTab;

  const bodyHtml = () => `
    <div style="text-align:center;margin-bottom:14px;">
      <div class="brand-mark lg">${ic('grad', 'ic-lg')}</div>
      <p class="muted sm">${tab === 'login' ? 'เข้าสู่ระบบด้วยบัญชีคุณครูหรือนักเรียน' : 'สร้างบัญชีนักเรียนเพื่อเข้าใช้งานห้องเรียน'}</p>
    </div>
    <div class="seg-tabs">
      <button type="button" class="${tab === 'login' ? 'active' : ''}" data-auth-tab="login">เข้าสู่ระบบ</button>
      <button type="button" class="${tab === 'register' ? 'active' : ''}" data-auth-tab="register">สมัครสมาชิก</button>
    </div>

    ${tab === 'login' ? `
      <form id="login-form" class="stack-sm">
        <div class="field">
          <label class="field-label">ชื่อผู้ใช้ หรือ อีเมล</label>
          <span class="input-icon">${ic('user')}<input name="username" required autocomplete="username" placeholder="เช่น teacher หรือ student" /></span>
        </div>
        <div class="field">
          <label class="field-label">รหัสผ่าน</label>
          <span class="input-icon">${ic('lock')}<input type="password" name="password" required autocomplete="current-password" placeholder="กรอกรหัสผ่าน" /></span>
        </div>
        <div id="auth-err" class="alert-err hidden"></div>
        <button type="submit" class="btn primary lg block" style="margin-top:6px;">เข้าสู่ระบบ</button>
      </form>
    ` : `
      <form id="register-form" class="stack-sm">
        <div class="field">
          <label class="field-label">ชื่อ-นามสกุลที่แสดง *</label>
          <input class="input" name="display_name" required placeholder="เช่น นายสมชาย เรียนดี" />
        </div>
        <div class="grid-2">
          <div class="field">
            <label class="field-label">ชื่อผู้ใช้ (อังกฤษ) *</label>
            <input class="input" name="username" required pattern="[a-zA-Z0-9._-]{3,32}" placeholder="เช่น somchai01" />
          </div>
          <div class="field">
            <label class="field-label">ชั้น / ห้อง</label>
            <input class="input" name="classroom" placeholder="เช่น ม.5/1" />
          </div>
        </div>
        <div class="field">
          <label class="field-label">อีเมล (ไม่บังคับ)</label>
          <input class="input" type="email" name="email" placeholder="student@school.ac.th" />
        </div>
        <div class="field">
          <label class="field-label">รหัสผ่าน (อย่างน้อย 6 ตัวอักษร) *</label>
          <input class="input" type="password" name="password" required minlength="6" />
        </div>
        <div id="auth-err" class="alert-err hidden"></div>
        <button type="submit" class="btn primary lg block" style="margin-top:6px;">สมัครสมาชิก</button>
      </form>
    `}
  `;

  const mount = (root) => {
    root.querySelectorAll('[data-auth-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        tab = b.dataset.authTab;
        root.querySelector('.modal-body').innerHTML = bodyHtml();
        mount(root);
      });
    });

    const errEl = root.querySelector('#auth-err');
    const showErr = (m) => { errEl.textContent = m; errEl.classList.remove('hidden'); };

    root.querySelector('#login-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      const fd = new FormData(e.target);
      const iden = String(fd.get('username') || '').trim().toLowerCase();
      const pw = String(fd.get('password') || '');
      const hash = await sha256Hex(pw);
      const found = state.data.users.find(
        (u) => (String(u.username).toLowerCase() === iden || String(u.email || '').toLowerCase() === iden) && u.pass_hash === hash
      );
      if (!found) return showErr('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง (ตัวอย่างคุณครู: teacher / teacher1234)');
      saveSession(found);
      closeModal();
      toast(`ยินดีต้อนรับ ${found.display_name}`);
      if (found.role === 'admin' && state.route !== 'attendance' && state.route !== 'students') {
        window.location.hash = '#admin';
      } else {
        render();
      }
    });

    root.querySelector('#register-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      const fd = new FormData(e.target);
      const username = String(fd.get('username') || '').trim().toLowerCase();
      const displayName = String(fd.get('display_name') || '').trim();
      const classroom = String(fd.get('classroom') || '').trim();
      const email = String(fd.get('email') || '').trim().toLowerCase();
      const pw = String(fd.get('password') || '');

      if (state.data.users.some((u) => String(u.username).toLowerCase() === username)) {
        return showErr('ชื่อผู้ใช้นี้มีผู้ใช้งานแล้ว กรุณาเลือกชื่ออื่น');
      }
      const user = {
        id: uid('usr'),
        username,
        pass_hash: await sha256Hex(pw),
        role: 'student',
        display_name: displayName,
        classroom,
        email,
        created_at: Date.now(),
      };
      state.data.users.push(user);
      saveLocal();
      saveSession(user);
      closeModal();
      toast('สมัครสมาชิกสำเร็จ ยินดีต้อนรับ!');
      render();
      await gasPost('upsertUser', user);
    });
  };

  openModal('เข้าสู่ระบบ / สมัครสมาชิก', bodyHtml(), { onMount: mount });
}

/* ───────────────────────── QR SHARE MODAL ───────────────────────── */
function openQrModal(opts = {}) {
  let shareUrl = opts?.url || '';
  if (!shareUrl) {
    const shareUrlObj = new URL(window.location.href.split('#')[0]);
    if (state.gasUrl) shareUrlObj.searchParams.set('api', state.gasUrl);
    shareUrl = shareUrlObj.toString();
  }
  const modalTitle = opts?.title || 'QR Code แชร์ลิงก์เว็บไซต์';
  const modalSub = opts?.subtitle || (state.gasUrl
    ? 'สแกน QR นี้แล้วเว็บจะเชื่อมกับ Google Sheets ของคุณครูให้อัตโนมัติทันที'
    : 'แชร์ QR Code หรือลิงก์นี้ให้นักเรียนเข้าสู่หน้าเว็บได้เลย');

  let svgQr = '';
  try {
    const q = qrcode(0, 'M');
    q.addData(shareUrl);
    q.make();
    svgQr = q.createSvgTag({ scalable: true, margin: 2 });
  } catch { svgQr = '<p class="muted">ไม่สามารถสร้าง QR ได้</p>'; }

  openModal(modalTitle, `
    <div class="stack-sm" style="text-align:center;">
      <p class="muted sm">${esc(modalSub)}</p>
      <div class="qr-box"><div style="width:210px;height:210px;">${svgQr}</div></div>
      <div class="row" style="gap:8px;">
        <input class="input" id="qr-url-inp" readonly value="${esc(shareUrl)}" />
        <button type="button" class="btn primary" id="btn-copy-qr">${ic('copy', 'ic-sm')} คัดลอก</button>
      </div>
    </div>
  `, {
    onMount: (m) => {
      m.querySelector('#btn-copy-qr').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(shareUrl); toast('คัดลอกลิงก์เรียบร้อยแล้ว'); }
        catch { m.querySelector('#qr-url-inp').select(); document.execCommand('copy'); toast('คัดลอกลิงก์แล้ว'); }
      });
    },
  });
}

/* ───────────────────────── ADMIN PANEL ───────────────────────── */
function renderAdmin(root) {
  const d = state.data;
  const unread = d.messages.filter((m) => !m.is_read).length;
  const schedCount = (d.schedules || []).length;

  const tabs = [
    { id: 'banners', label: `แบนเนอร์ (${d.banners.length})`, icon: 'image' },
    { id: 'courses', label: `รายวิชา (${d.courses.length})`, icon: 'list' },
    { id: 'lessons', label: `เนื้อหา & สไลด์ (${d.lessons.length})`, icon: 'slides' },
    { id: 'students', label: 'นักเรียน (13 ห้อง)', icon: 'users' },
    { id: 'schedules', label: `กำหนดการ (${schedCount})`, icon: 'calendar' },
    { id: 'announcements', label: `ประกาศ (${d.announcements.length})`, icon: 'megaphone' },
    { id: 'settings', label: 'ตั้งค่า & Google Sheets', icon: 'sheet' },
    { id: 'messages', label: `ข้อความ${unread ? ` (${unread})` : ''}`, icon: 'msg' },
    { id: 'users', label: `ผู้ใช้ (${d.users.length})`, icon: 'user' },
  ];

  root.innerHTML = `
    <div class="stack">
      <div class="row-between">
        <div>
          <h1 style="font-size:23px;font-weight:800;display:flex;align-items:center;gap:9px;">
            <span style="color:var(--pri);display:inline-flex;">${ic('shield', 'ic-lg')}</span> ระบบหลังบ้านคุณครู
          </h1>
          <p class="muted" style="margin-top:3px;">เพิ่มรูปแบนเนอร์ ฝังสไลด์ จัดการรายชื่อนักเรียน 13 ห้อง ตั้งกำหนดการสอบ และเชื่อมต่อ Google Sheets</p>
        </div>
        <div class="row">
          ${state.gasUrl ? `<button type="button" class="btn sm" id="adm-sync-now">${ic('refresh', 'ic-sm')} ซิงก์ตอนนี้</button>` : ''}
          <a href="#home" class="btn sm soft">${ic('home', 'ic-sm')} ดูหน้าเว็บจริง</a>
        </div>
      </div>

      <div class="admin-tabs" role="tablist">
        ${tabs.map((t) => `
          <button type="button" class="${state.adminTab === t.id ? 'active' : ''}" data-atab="${t.id}">
            ${ic(t.icon, 'ic-sm')} ${esc(t.label)}
          </button>
        `).join('')}
      </div>

      <div id="adm-body"></div>
    </div>
  `;

  root.querySelector('#adm-sync-now')?.addEventListener('click', () => syncFromGas(false));
  root.querySelectorAll('[data-atab]').forEach((b) => b.addEventListener('click', () => { state.adminTab = b.dataset.atab; render(); }));

  const body = root.querySelector('#adm-body');
  if (state.adminTab === 'banners') renderAdminBanners(body);
  else if (state.adminTab === 'courses') renderAdminCourses(body);
  else if (state.adminTab === 'lessons') renderAdminLessons(body);
  else if (state.adminTab === 'students') {
    body.innerHTML = '<div class="card" style="padding:32px;text-align:center;"><b>กำลังเปิดฐานข้อมูลนักเรียน 13 ห้อง…</b></div>';
    loadAttendanceMod().then((mod) => {
      if (state.route !== 'admin' || state.adminTab !== 'students') return;
      mod.mountStudentsView(body, buildAttendanceHost(), { embedded: true });
    }).catch(() => {
      body.innerHTML = '<div class="empty-box">ไม่สามารถโหลดรายชื่อนักเรียนได้</div>';
    });
  }
  else if (state.adminTab === 'schedules') renderAdminSchedules(body);
  else if (state.adminTab === 'announcements') renderAdminAnnouncements(body);
  else if (state.adminTab === 'settings') renderAdminSettings(body);
  else if (state.adminTab === 'messages') renderAdminMessages(body);
  else if (state.adminTab === 'users') renderAdminUsers(body);
}

/* 1. Admin Banners (With Image Upload + Full-Image Canva Mode + Reorder Up/Down) */
function renderAdminBanners(el) {
  const list = [...state.data.banners].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  el.innerHTML = `
    <div class="stack-sm">
      <div class="row-between">
        <div>
          <h3>สไลด์แบนเนอร์กดไปต่อ</h3>
          <p class="muted sm">อัปโหลดรูปแบนเนอร์ (รองรับโหมดแสดงรูปเต็มใบจาก Canva) ใส่ลิงก์ปลายทาง และกดเลื่อนลำดับได้</p>
        </div>
        <button type="button" class="btn primary" id="btn-add-banner">${ic('plus', 'ic-sm')} เพิ่มรูปแบนเนอร์</button>
      </div>
      ${list.length ? list.map((b, i) => {
        const kKey = !b.image_url ? (b.hero_style || (b.id === 'bn_civic' ? 'civic' : b.id === 'bn_social' ? 'social' : b.id === 'bn_history' ? 'history' : '')) : '';
        const kPreset = kKey ? KINETIC_HERO_PRESETS[kKey] : null;
        const thumbUrl = b.image_url || kPreset?.bg || '';
        return `
        <div class="st-row">
          <div class="admin-thumb ${thumbUrl ? '' : `bg-${esc(b.theme || 'mist')}`}" style="${thumbUrl ? `background-image:url('${esc(thumbUrl)}')` : ''}">
            ${thumbUrl ? '' : `สไลด์ ${i + 1}`}
          </div>
          <div class="flex1">
            <div class="row-wrap" style="gap:6px;margin-bottom:4px;">
              <b>${esc(b.title)}</b>
              ${b.is_active !== false ? `<span class="badge ok">แสดงผล</span>` : `<span class="badge">ซ่อนอยู่</span>`}
              ${kPreset ? `<span class="badge pri">3D Kinetic Hero</span>` : b.image_only ? `<span class="badge pri">รูปเต็มใบ</span>` : ''}
            </div>
            <div class="muted sm">ลิงก์: <code>${esc(b.link_url || '#courses')}</code> ${b.open_new_tab ? '· แท็บใหม่' : ''} · ลำดับ ${i + 1}</div>
          </div>
          <div class="row" style="gap:6px;">
            <button type="button" class="icon-btn" data-mv-bn="${esc(b.id)}" data-dir="-1" title="เลื่อนขึ้น" ${i === 0 ? 'disabled' : ''}>${ic('chev-u', 'ic-sm')}</button>
            <button type="button" class="icon-btn" data-mv-bn="${esc(b.id)}" data-dir="1" title="เลื่อนลง" ${i === list.length - 1 ? 'disabled' : ''}>${ic('chev-d', 'ic-sm')}</button>
            <button type="button" class="btn sm" data-edit-bn="${esc(b.id)}">${ic('edit', 'ic-sm')} แก้ไข</button>
            <button type="button" class="btn sm danger" data-del-bn="${esc(b.id)}">${ic('trash', 'ic-sm')}</button>
          </div>
        </div>
      `;
      }).join('') : `<div class="empty-box">ยังไม่มีแบนเนอร์ กด "เพิ่มรูปแบนเนอร์" เพื่อสร้างสไลด์แรก</div>`}
    </div>
  `;

  el.querySelector('#btn-add-banner').addEventListener('click', () => openBannerModal(null));
  el.querySelectorAll('[data-edit-bn]').forEach((b) => b.addEventListener('click', () => openBannerModal(state.data.banners.find((x) => x.id === b.dataset.editBn))));
  el.querySelectorAll('[data-mv-bn]').forEach((btn) => btn.addEventListener('click', async () => {
    const id = btn.dataset.mvBn;
    const dir = Number(btn.dataset.dir);
    const ordered = [...state.data.banners].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
    const idx = ordered.findIndex((x) => x.id === id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= ordered.length) return;
    [ordered[idx], ordered[swapIdx]] = [ordered[swapIdx], ordered[idx]];
    ordered.forEach((b, k) => { b.sort_order = k + 1; });
    state.data.banners = ordered;
    saveLocal();
    render();
    await gasPost('upsertBanner', ordered[idx]);
    await gasPost('upsertBanner', ordered[swapIdx]);
  }));
  el.querySelectorAll('[data-del-bn]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('ยืนยันการลบแบนเนอร์นี้?')) return;
    const id = b.dataset.delBn;
    state.data.banners = state.data.banners.filter((x) => x.id !== id);
    saveLocal();
    toast('ลบแบนเนอร์เรียบร้อยแล้ว');
    render();
    await gasPost('deleteBanner', { id });
  }));
}

function openBannerModal(item) {
  const isEdit = Boolean(item);
  openModal(isEdit ? 'แก้ไขแบนเนอร์' : 'เพิ่มรูปแบนเนอร์ใหม่', `
    <form id="bn-form" class="stack-sm">
      <div class="field">
        <label class="field-label">รูปภาพแบนเนอร์ / ไฟล์ GIF ขยับได้ (อัปโหลดจากเครื่อง หรือวางลิงก์)</label>
        <div class="upload-box">
          <img id="bn-prev" class="upload-preview ${item?.image_url ? '' : 'hidden'}" src="${esc(item?.image_url || '')}" alt="preview" />
          <div class="flex1 stack-sm" style="gap:8px;">
            <input class="input" name="image_url" id="bn-img-url" value="${esc(item?.image_url || '')}" placeholder="วาง URL รูป/GIF https://... หรือกดปุ่มอัปโหลดด้านล่าง" />
            <div class="row-wrap">
              <label class="btn sm primary" style="cursor:pointer;">
                ${ic('upload', 'ic-sm')} เลือกรูป / GIF ขยับได้
                <input type="file" id="bn-file" accept="image/*,.gif" hidden />
              </label>
              <button type="button" class="btn sm ghost" id="bn-clear-img">ล้างรูป (ใช้สีพื้นหลัง)</button>
            </div>
          </div>
        </div>
      </div>

      <label class="switch">
        <input type="checkbox" name="image_only" ${item?.image_only ? 'checked' : ''} />
        <span class="switch-ui"></span>
        <span><b>โหมดแสดงรูปเต็มใบ (ไม่ซ้อนข้อความทับ)</b> — เหมาะกับรูปแบนเนอร์ที่ทำข้อความจาก Canva มาแล้ว</span>
      </label>

      <div class="field">
        <label class="field-label">หัวข้อแบนเนอร์ *</label>
        <input class="input" name="title" required value="${esc(item?.title || '')}" placeholder="เช่น เข้าสู่ห้องเรียนออนไลน์ วิชาดนตรี 2" />
      </div>
      <div class="field">
        <label class="field-label">คำอธิบายสั้น ๆ</label>
        <textarea class="input" name="subtitle" style="min-height:72px;">${esc(item?.subtitle || '')}</textarea>
      </div>
      <div class="grid-2">
        <div class="field"><label class="field-label">ป้ายกำกับด้านบน</label><input class="input" name="badge" value="${esc(item?.badge || 'แนะนำ')}" /></div>
        <div class="field"><label class="field-label">ข้อความบนปุ่มกดไปต่อ</label><input class="input" name="cta_label" value="${esc(item?.cta_label || 'กดเพื่อไปต่อ')}" /></div>
      </div>
      <div class="grid-2">
        <div class="field">
          <label class="field-label">ลิงก์ปลายทางเมื่อคลิก *</label>
          <input class="input" name="link_url" value="${esc(item?.link_url || '#courses')}" placeholder="#courses หรือ https://..." />
          <small>ใส่ #courses, #lessons, #contact หรือลิงก์เว็บอื่น https://...</small>
        </div>
        <div class="field">
          <label class="field-label">ธีมสีพื้นหลัง (เมื่อไม่ได้ใส่รูป)</label>
          <select class="input" name="theme">
            ${BG_THEMES.map((t) => `<option value="${t.id}" ${(item?.theme || 'mist') === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="row-wrap" style="gap:18px;margin-top:4px;">
        <label class="switch"><input type="checkbox" name="open_new_tab" ${item?.open_new_tab ? 'checked' : ''} /><span class="switch-ui"></span>เปิดลิงก์ในแท็บใหม่</label>
        <label class="switch"><input type="checkbox" name="is_active" ${item ? (item.is_active !== false ? 'checked' : '') : 'checked'} /><span class="switch-ui"></span>แสดงบนหน้าเว็บ</label>
      </div>
      <div class="row" style="justify-content:flex-end;margin-top:8px;">
        <button type="button" class="btn" data-close-modal>ยกเลิก</button>
        <button type="submit" class="btn primary">${isEdit ? 'บันทึกการแก้ไข' : 'เพิ่มแบนเนอร์'}</button>
      </div>
    </form>
  `, {
    large: true,
    onMount: (m) => {
      const inp = m.querySelector('#bn-img-url');
      const prev = m.querySelector('#bn-prev');
      inp.addEventListener('input', () => {
        const u = sanitizeUrl(inp.value, '');
        if (u) { prev.src = u; prev.classList.remove('hidden'); } else prev.classList.add('hidden');
      });
      m.querySelector('#bn-file').addEventListener('change', async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          const dataUrl = await compressImageFile(f, 1180, 42000);
          inp.value = dataUrl;
          prev.src = dataUrl;
          prev.classList.remove('hidden');
          toast('อัปโหลดและปรับขนาดรูปแบนเนอร์เรียบร้อย!');
        } catch (err) { toast(err.message, 'err'); }
      });
      m.querySelector('#bn-clear-img').addEventListener('click', () => { inp.value = ''; prev.classList.add('hidden'); });

      m.querySelector('#bn-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rec = {
          id: item?.id || uid('bn'),
          title: String(fd.get('title') || '').trim(),
          subtitle: String(fd.get('subtitle') || '').trim(),
          badge: String(fd.get('badge') || '').trim(),
          cta_label: String(fd.get('cta_label') || 'กดเพื่อไปต่อ').trim(),
          link_url: sanitizeUrl(fd.get('link_url'), '#courses'),
          sort_order: item?.sort_order ?? state.data.banners.length + 1,
          image_url: sanitizeUrl(fd.get('image_url'), ''),
          image_only: fd.get('image_only') === 'on',
          hero_style: item?.hero_style || '',
          theme: String(fd.get('theme') || 'mist'),
          open_new_tab: fd.get('open_new_tab') === 'on',
          is_active: fd.get('is_active') === 'on',
        };
        if (isEdit) state.data.banners = state.data.banners.map((x) => (x.id === rec.id ? rec : x));
        else state.data.banners.push(rec);
        saveLocal();
        closeModal();
        toast(isEdit ? 'บันทึกแบนเนอร์แล้ว' : 'เพิ่มแบนเนอร์ใหม่แล้ว');
        render();
        await gasPost('upsertBanner', rec);
      });
    },
  });
}

/* 2. Admin Courses (With Cover Image Upload!) */
function renderAdminCourses(el) {
  const list = [...state.data.courses].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  el.innerHTML = `
    <div class="stack-sm">
      <div class="row-between">
        <div><h3>จัดการรายวิชา</h3><p class="muted sm">เพิ่มรายวิชา อัปโหลดรูปปก หรือใส่ลิงก์เว็บห้องเรียนภายนอก</p></div>
        <button type="button" class="btn primary" id="btn-add-cs">${ic('plus', 'ic-sm')} เพิ่มรายวิชา</button>
      </div>
      ${list.map((c) => `
        <div class="st-row">
          <div class="admin-thumb ${c.image_url ? '' : `bg-${esc(c.theme || 'mist')}`}" style="${c.image_url ? `background-image:url('${esc(c.image_url)}')` : ''}">
            ${c.image_url ? '' : esc(c.code || 'วิชา')}
          </div>
          <div class="flex1">
            <div class="row-wrap" style="gap:6px;margin-bottom:4px;">
              <b>${esc(c.title)}</b>
              ${c.level ? `<span class="badge">${esc(c.level)}</span>` : ''}
              ${c.is_active !== false ? `<span class="badge ok">เปิดสอน</span>` : `<span class="badge">ซ่อน</span>`}
            </div>
            <div class="muted sm">${esc(c.category)} ${c.link_url ? `· ลิงก์: ${esc(c.link_url)}` : '· เปิดหน้าเนื้อหาในเว็บ'}</div>
          </div>
          <div class="row">
            <button type="button" class="btn sm" data-edit-cs="${esc(c.id)}">${ic('edit', 'ic-sm')} แก้ไข</button>
            <button type="button" class="btn sm danger" data-del-cs="${esc(c.id)}">${ic('trash', 'ic-sm')}</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
  el.querySelector('#btn-add-cs').addEventListener('click', () => openCourseModal(null));
  el.querySelectorAll('[data-edit-cs]').forEach((b) => b.addEventListener('click', () => openCourseModal(state.data.courses.find((x) => x.id === b.dataset.editCs))));
  el.querySelectorAll('[data-del-cs]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('ยืนยันการลบรายวิชานี้?')) return;
    const id = b.dataset.delCs;
    state.data.courses = state.data.courses.filter((x) => x.id !== id);
    saveLocal();
    toast('ลบรายวิชาแล้ว');
    render();
    await gasPost('deleteCourse', { id });
  }));
}

function openCourseModal(item) {
  const isEdit = Boolean(item);
  openModal(isEdit ? 'แก้ไขรายวิชา' : 'เพิ่มรายวิชาใหม่', `
    <form id="cs-form" class="stack-sm">
      <div class="grid-2">
        <div class="field"><label class="field-label">รหัสวิชา</label><input class="input" name="code" value="${esc(item?.code || '')}" placeholder="เช่น ศ33102" /></div>
        <div class="field"><label class="field-label">ระดับชั้น</label><input class="input" name="level" value="${esc(item?.level || '')}" placeholder="เช่น ม.6" /></div>
      </div>
      <div class="field"><label class="field-label">ชื่อรายวิชา *</label><input class="input" name="title" required value="${esc(item?.title || '')}" /></div>
      <div class="field">
        <label class="field-label">รูปปกรายวิชา (ไม่บังคับ)</label>
        <div class="upload-box">
          <img id="cs-prev" class="upload-preview ${item?.image_url ? '' : 'hidden'}" src="${esc(item?.image_url || '')}" alt="preview" />
          <div class="flex1 stack-sm" style="gap:8px;">
            <input class="input" name="image_url" id="cs-img-url" value="${esc(item?.image_url || '')}" placeholder="วาง URL รูป หรือกดอัปโหลด" />
            <div class="row-wrap">
              <label class="btn sm soft" style="cursor:pointer;">${ic('upload', 'ic-sm')} อัปโหลดรูปปก<input type="file" id="cs-file" accept="image/*" hidden /></label>
              <button type="button" class="btn sm ghost" id="cs-clear-img">ใช้สีพื้นหลัง</button>
            </div>
          </div>
        </div>
      </div>
      <div class="grid-2">
        <div class="field"><label class="field-label">หมวดหมู่</label><input class="input" name="category" value="${esc(item?.category || 'วิชาพื้นฐาน')}" /></div>
        <div class="field"><label class="field-label">ธีมสีปก (เมื่อไม่ใส่รูป)</label><select class="input" name="theme">${BG_THEMES.map((t) => `<option value="${t.id}" ${(item?.theme || 'mist') === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}</select></div>
      </div>
      <div class="field"><label class="field-label">คำอธิบายรายวิชา</label><textarea class="input" name="description" style="min-height:80px;">${esc(item?.description || '')}</textarea></div>
      <div class="field"><label class="field-label">ลิงก์ห้องเรียนภายนอก (เว้นว่างถ้าต้องการให้เปิดหน้าเนื้อหาในเว็บ)</label><input class="input" name="link_url" value="${esc(item?.link_url || '')}" placeholder="https://..." /></div>
      <div class="row-wrap" style="gap:18px;">
        <label class="switch"><input type="checkbox" name="open_new_tab" ${item?.open_new_tab ? 'checked' : ''} /><span class="switch-ui"></span>เปิดแท็บใหม่</label>
        <label class="switch"><input type="checkbox" name="is_active" ${item ? (item.is_active !== false ? 'checked' : '') : 'checked'} /><span class="switch-ui"></span>แสดงผล</label>
      </div>
      <div class="row" style="justify-content:flex-end;margin-top:8px;">
        <button type="button" class="btn" data-close-modal>ยกเลิก</button>
        <button type="submit" class="btn primary">${isEdit ? 'บันทึก' : 'เพิ่มรายวิชา'}</button>
      </div>
    </form>
  `, {
    large: true,
    onMount: (m) => {
      const inp = m.querySelector('#cs-img-url');
      const prev = m.querySelector('#cs-prev');
      m.querySelector('#cs-file').addEventListener('change', async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          const dataUrl = await compressImageFile(f, 900, 36000);
          inp.value = dataUrl;
          prev.src = dataUrl;
          prev.classList.remove('hidden');
          toast('อัปโหลดรูปปกรายวิชาแล้ว');
        } catch (err) { toast(err.message, 'err'); }
      });
      m.querySelector('#cs-clear-img').addEventListener('click', () => { inp.value = ''; prev.classList.add('hidden'); });

      m.querySelector('#cs-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rec = {
          id: item?.id || uid('cs'),
          code: String(fd.get('code') || '').trim(),
          title: String(fd.get('title') || '').trim(),
          level: String(fd.get('level') || '').trim(),
          category: String(fd.get('category') || 'ทั่วไป').trim(),
          theme: String(fd.get('theme') || 'mist'),
          description: String(fd.get('description') || '').trim(),
          link_url: sanitizeUrl(fd.get('link_url'), ''),
          image_url: sanitizeUrl(fd.get('image_url'), ''),
          sort_order: item?.sort_order ?? state.data.courses.length + 1,
          open_new_tab: fd.get('open_new_tab') === 'on',
          is_active: fd.get('is_active') === 'on',
        };
        if (isEdit) state.data.courses = state.data.courses.map((x) => (x.id === rec.id ? rec : x));
        else state.data.courses.push(rec);
        saveLocal();
        closeModal();
        toast(isEdit ? 'แก้ไขรายวิชาแล้ว' : 'เพิ่มรายวิชาแล้ว');
        render();
        await gasPost('upsertCourse', rec);
      });
    },
  });
}

/* 3. Admin Lessons (With Slide Embed + Multi-Media + Cover Image + 1-Click Pinning!) */
function renderAdminLessons(el) {
  const list = [...state.data.lessons].sort((a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0) || (Number(b.created_at) || 0) - (Number(a.created_at) || 0));
  el.innerHTML = `
    <div class="stack-sm">
      <div class="row-between">
        <div>
          <h3>จัดการเนื้อหา สไลด์ สื่อประกอบ & ปักหมุด</h3>
          <p class="muted sm">วางลิงก์สไลด์ (Google Slides / Canva) แนบคลิป YouTube ใบงาน PDF แบบทดสอบ และกด 📌 เพื่อปักหมุดขึ้นหน้าแรกได้ทันที</p>
        </div>
        <button type="button" class="btn primary" id="btn-add-ls">${ic('plus', 'ic-sm')} เพิ่มเนื้อหา / สไลด์</button>
      </div>
      ${list.map((l) => {
        const c = getCourseById(l.course_id);
        return `
          <div class="st-row ${l.is_pinned ? 'is-pinned' : ''}">
            ${l.image_url ? `<img class="lesson-mini-thumb" src="${esc(l.image_url)}" alt="" />` : ''}
            <div class="flex1">
              <div class="row-wrap" style="gap:6px;margin-bottom:4px;">
                ${isRecentLesson(l) ? `<span class="badge new-tag">NEW</span>` : ''}
                ${l.is_pinned ? `<span class="badge warn">${ic('thumbtack', 'ic-sm')} ปักหมุด</span>` : ''}
                ${l.slide_url ? `<span class="badge ok">${ic('slides', 'ic-sm')} สไลด์</span>` : ''}
                ${l.video_url ? `<span class="badge">${ic('video', 'ic-sm')} วิดีโอ</span>` : ''}
                ${l.worksheet_url ? `<span class="badge">${ic('file', 'ic-sm')} ใบงาน</span>` : ''}
                ${l.quiz_url ? `<span class="badge">${ic('quiz', 'ic-sm')} แบบทดสอบ</span>` : ''}
                <b>${esc(l.title)}</b>
                ${c ? `<span class="badge pri">${esc(c.title)}</span>` : ''}
              </div>
              <div class="muted sm">${esc(l.summary || '')}</div>
            </div>
            <div class="row" style="gap:6px;">
              <button type="button" class="icon-btn" data-qr-ls="${esc(l.id)}" title="QR Code หัวข้อนี้">${ic('qr', 'ic-sm')}</button>
              <button type="button" class="icon-btn ${l.is_pinned ? 'pinned' : ''}" data-pin-ls="${esc(l.id)}" title="${l.is_pinned ? 'เลิกปักหมุด' : 'ปักหมุดขึ้นหน้าแรก'}">
                ${ic('thumbtack', 'ic-sm')}
              </button>
              <button type="button" class="btn sm" data-edit-ls="${esc(l.id)}">${ic('edit', 'ic-sm')} แก้ไข</button>
              <button type="button" class="btn sm danger" data-del-ls="${esc(l.id)}">${ic('trash', 'ic-sm')}</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
  el.querySelector('#btn-add-ls').addEventListener('click', () => openLessonFormModal(null));
  el.querySelectorAll('[data-qr-ls]').forEach((b) => b.addEventListener('click', () => {
    const found = state.data.lessons.find((x) => x.id === b.dataset.qrLs);
    if (!found) return;
    openQrModal({
      title: `QR หัวข้อ: ${found.title}`,
      subtitle: 'สแกน QR Code นี้เพื่อเปิดหน้าสไลด์และสื่อของหัวข้อนี้ได้ทันทีบนมือถือ',
      url: getTopicShareUrl(found),
    });
  }));
  el.querySelectorAll('[data-pin-ls]').forEach((b) => b.addEventListener('click', async () => {
    const id = b.dataset.pinLs;
    let updated = null;
    state.data.lessons = state.data.lessons.map((x) => {
      if (x.id === id) { updated = { ...x, is_pinned: !x.is_pinned }; return updated; }
      return x;
    });
    saveLocal();
    toast(updated?.is_pinned ? '📌 ปักหมุดเนื้อหาขึ้นหน้าแรกแล้ว!' : 'เลิกปักหมุดเนื้อหาแล้ว');
    render();
    if (updated) await gasPost('upsertLesson', updated);
  }));
  el.querySelectorAll('[data-edit-ls]').forEach((b) => b.addEventListener('click', () => openLessonFormModal(state.data.lessons.find((x) => x.id === b.dataset.editLs))));
  el.querySelectorAll('[data-del-ls]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('ยืนยันการลบเนื้อหานี้?')) return;
    const id = b.dataset.delLs;
    state.data.lessons = state.data.lessons.filter((x) => x.id !== id);
    saveLocal();
    toast('ลบเนื้อหาแล้ว');
    render();
    await gasPost('deleteLesson', { id });
  }));
}

function openLessonFormModal(item) {
  const isEdit = Boolean(item);
  openModal(isEdit ? 'แก้ไขเนื้อหา / สไลด์และสื่อประกอบ' : 'เพิ่มเนื้อหา / สไลด์ใหม่', `
    <form id="ls-form" class="stack-sm">
      <div class="grid-2">
        <div class="field">
          <label class="field-label">รายวิชา</label>
          <select class="input" name="course_id">
            <option value="">-- ทั่วไป --</option>
            ${state.data.courses.map((c) => `<option value="${esc(c.id)}" ${String(item?.course_id) === String(c.id) ? 'selected' : ''}>${esc(c.code ? `${c.code} · ` : '')}${esc(c.title)}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label class="field-label">เวลาเรียนโดยประมาณ</label><input class="input" name="duration" value="${esc(item?.duration || '')}" placeholder="เช่น 25 นาที" /></div>
      </div>

      <div class="field"><label class="field-label">ชื่อหัวข้อเนื้อหา *</label><input class="input" name="title" required value="${esc(item?.title || '')}" placeholder="เช่น หน่วยที่ 1: พื้นฐานสำคัญ + สไลด์ประกอบ" /></div>

      <div class="field">
        <label class="field-label">ลิงก์สไลด์หลัก (ฝังให้เปิดเลื่อนดูและนำเสนอเต็มจอได้ทันที!)</label>
        <input class="input" name="slide_url" value="${esc(item?.slide_url || '')}" placeholder="วางลิงก์ Google Slides, Canva หรือ Google Drive PDF" />
        <small>รองรับอัตโนมัติ: ลิงก์แชร์ Google Slides · ลิงก์ Canva · ลิงก์ไฟล์ PDF ใน Google Drive</small>
      </div>

      <div class="grid-2">
        <div class="field">
          <label class="field-label">คลิปวิดีโอประกอบ (YouTube · ไม่บังคับ)</label>
          <input class="input" name="video_url" value="${esc(item?.video_url || '')}" placeholder="https://youtu.be/... หรือ youtube.com/watch?v=..." />
        </div>
        <div class="field">
          <label class="field-label">ใบงาน / เอกสาร PDF (ไม่บังคับ)</label>
          <input class="input" name="worksheet_url" value="${esc(item?.worksheet_url || '')}" placeholder="ลิงก์ Google Drive / PDF / Liveworksheets" />
        </div>
      </div>

      <div class="field">
        <label class="field-label">แบบทดสอบ / ควิซทบทวน (Google Forms · Quizizz · Kahoot · ไม่บังคับ)</label>
        <input class="input" name="quiz_url" value="${esc(item?.quiz_url || '')}" placeholder="https://forms.gle/... หรือ quizizz.com/..." />
      </div>

      <div class="field">
        <label class="field-label">รูปภาพปก / รูปประกอบเนื้อหา (ไม่บังคับ)</label>
        <div class="upload-box">
          <img id="ls-prev" class="upload-preview ${item?.image_url ? '' : 'hidden'}" src="${esc(item?.image_url || '')}" alt="preview" />
          <div class="flex1 stack-sm" style="gap:8px;">
            <input class="input" name="image_url" id="ls-img-url" value="${esc(item?.image_url || '')}" placeholder="วาง URL รูป หรืออัปโหลดจากเครื่อง" />
            <div class="row-wrap">
              <label class="btn sm soft" style="cursor:pointer;">${ic('upload', 'ic-sm')} อัปโหลดรูปประกอบ<input type="file" id="ls-file" accept="image/*" hidden /></label>
              <button type="button" class="btn sm ghost" id="ls-clear-img">ลบรูป</button>
            </div>
          </div>
        </div>
      </div>

      <div class="field"><label class="field-label">คำอธิบายย่อ (ไม่บังคับ)</label><input class="input" name="summary" value="${esc(item?.summary || '')}" /></div>
      <div class="field"><label class="field-label">รายละเอียดเพิ่มเติม (ไม่บังคับ)</label><textarea class="input" name="content" style="min-height:90px;">${esc(item?.content || '')}</textarea></div>

      <div class="grid-2">
        <div class="field"><label class="field-label">ลิงก์อ้างอิงเพิ่มเติม (ไม่บังคับ)</label><input class="input" name="resource_url" value="${esc(item?.resource_url || '')}" placeholder="https://..." /></div>
        <div class="field"><label class="field-label">ข้อความปุ่มลิงก์เพิ่มเติม</label><input class="input" name="resource_label" value="${esc(item?.resource_label || 'เปิดเอกสาร / ลิงก์เพิ่มเติม')}" /></div>
      </div>

      <div class="row-wrap" style="gap:18px;margin-top:4px;">
        <label class="switch"><input type="checkbox" name="is_pinned" ${item?.is_pinned ? 'checked' : ''} /><span class="switch-ui"></span>📌 ปักหมุดเนื้อหานี้ขึ้นหน้าแรก</label>
        <label class="switch"><input type="checkbox" name="is_published" ${item ? (item.is_published !== false ? 'checked' : '') : 'checked'} /><span class="switch-ui"></span>เผยแพร่บนหน้าเว็บ</label>
      </div>

      <div class="row" style="justify-content:flex-end;margin-top:8px;">
        <button type="button" class="btn" data-close-modal>ยกเลิก</button>
        <button type="submit" class="btn primary">${isEdit ? 'บันทึกการแก้ไข (ติดป้าย NEW)' : 'เพิ่มเนื้อหา'}</button>
      </div>
    </form>
  `, {
    large: true,
    onMount: (m) => {
      const inp = m.querySelector('#ls-img-url');
      const prev = m.querySelector('#ls-prev');
      m.querySelector('#ls-file').addEventListener('change', async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          const dataUrl = await compressImageFile(f, 960, 38000);
          inp.value = dataUrl;
          prev.src = dataUrl;
          prev.classList.remove('hidden');
          toast('อัปโหลดรูปประกอบเนื้อหาแล้ว');
        } catch (err) { toast(err.message, 'err'); }
      });
      m.querySelector('#ls-clear-img').addEventListener('click', () => { inp.value = ''; prev.classList.add('hidden'); });

      m.querySelector('#ls-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rec = {
          id: item?.id || uid('ls'),
          course_id: String(fd.get('course_id') || ''),
          title: String(fd.get('title') || '').trim(),
          summary: String(fd.get('summary') || '').trim(),
          content: String(fd.get('content') || '').trim(),
          image_url: sanitizeUrl(fd.get('image_url'), ''),
          slide_url: sanitizeUrl(fd.get('slide_url'), ''),
          video_url: sanitizeUrl(fd.get('video_url'), ''),
          worksheet_url: sanitizeUrl(fd.get('worksheet_url'), ''),
          quiz_url: sanitizeUrl(fd.get('quiz_url'), ''),
          resource_url: sanitizeUrl(fd.get('resource_url'), ''),
          resource_label: String(fd.get('resource_label') || 'เปิดเอกสาร / ลิงก์เพิ่มเติม').trim(),
          duration: String(fd.get('duration') || '').trim(),
          is_pinned: fd.get('is_pinned') === 'on',
          is_published: fd.get('is_published') === 'on',
          created_at: item?.created_at || Date.now(),
          updated_at: Date.now(),
        };
        if (isEdit) state.data.lessons = state.data.lessons.map((x) => (x.id === rec.id ? rec : x));
        else state.data.lessons.unshift(rec);
        saveLocal();
        closeModal();
        toast(isEdit ? 'บันทึกเนื้อหาและติดป้าย NEW แล้ว' : 'เพิ่มเนื้อหาใหม่เรียบร้อยแล้ว');
        render();
        await gasPost('upsertLesson', rec);
      });
    },
  });
}

/* 3.5 Admin Schedules (Deadlines & Exam Countdowns) */
function renderAdminSchedules(el) {
  const list = [...(state.data.schedules || [])]
    .map((sc) => ({ ...sc, _meta: getScheduleMeta(sc.due_date) }))
    .sort((a, b) => a._meta.daysLeft - b._meta.daysLeft);

  el.innerHTML = `
    <div class="stack-sm">
      <div class="row-between">
        <div>
          <h3>จัดการกำหนดการส่งงานและวันสอบ</h3>
          <p class="muted sm">ระบบจะคำนวณวันนับถอยหลัง ("วันนี้" / "พรุ่งนี้" / "อีก X วัน") แสดงบนหน้าแรกให้อัตโนมัติ</p>
        </div>
        <button type="button" class="btn primary" id="btn-add-sc">${ic('plus', 'ic-sm')} เพิ่มกำหนดการ</button>
      </div>
      ${list.length ? list.map((sc) => {
        const c = getCourseById(sc.course_id);
        return `
          <div class="st-row">
            <div class="sched-date">
              <span class="day num">${esc(sc._meta.day)}</span>
              <span class="mon">${esc(sc._meta.mon)}</span>
            </div>
            <div class="flex1">
              <div class="row-wrap" style="gap:6px;margin-bottom:4px;">
                <span class="countdown-pill ${sc._meta.cls}">${esc(sc._meta.label)}</span>
                <span class="badge">${esc(sc.category || 'ส่งงาน')}</span>
                ${c ? `<span class="badge pri">${esc(c.title)}</span>` : ''}
                ${sc.is_active === false ? `<span class="badge">ซ่อนอยู่</span>` : ''}
              </div>
              <div style="font-weight:700;color:var(--ink);">${esc(sc.title)}</div>
              ${sc.note ? `<div class="muted sm" style="margin-top:2px;">${esc(sc.note)}</div>` : ''}
            </div>
            <div class="row" style="gap:6px;">
              <button type="button" class="btn sm" data-edit-sc="${esc(sc.id)}">${ic('edit', 'ic-sm')} แก้ไข</button>
              <button type="button" class="btn sm danger" data-del-sc="${esc(sc.id)}">${ic('trash', 'ic-sm')}</button>
            </div>
          </div>
        `;
      }).join('') : `<div class="empty-box">ยังไม่มีกำหนดการ กด "+ เพิ่มกำหนดการ" เพื่อตั้งวันส่งงานหรือวันสอบ</div>`}
    </div>
  `;

  el.querySelector('#btn-add-sc').addEventListener('click', () => openScheduleFormModal(null));
  el.querySelectorAll('[data-edit-sc]').forEach((b) => b.addEventListener('click', () => {
    const found = (state.data.schedules || []).find((x) => x.id === b.dataset.editSc);
    if (found) openScheduleFormModal(found);
  }));
  el.querySelectorAll('[data-del-sc]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('ยืนยันการลบกำหนดการนี้?')) return;
    const id = b.dataset.delSc;
    state.data.schedules = (state.data.schedules || []).filter((x) => x.id !== id);
    saveLocal();
    toast('ลบกำหนดการแล้ว');
    render();
    await gasPost('deleteSchedule', { id });
  }));
}

function openScheduleFormModal(item) {
  const isEdit = Boolean(item);
  openModal(isEdit ? 'แก้ไขกำหนดการ' : 'เพิ่มกำหนดการส่งงาน / วันสอบ', `
    <form id="sc-form" class="stack-sm">
      <div class="field">
        <label class="field-label">หัวข้อกำหนดการ *</label>
        <input class="input" name="title" required value="${esc(item?.title || '')}" placeholder="เช่น สอบเก็บคะแนนหน่วยที่ 1 หรือ ส่งใบงานประชาธิปไตย" />
      </div>
      <div class="grid-2">
        <div class="field">
          <label class="field-label">วันที่ครบกำหนด *</label>
          <input class="input" type="date" name="due_date" required value="${esc(item?.due_date || isoDateOffset(7))}" />
        </div>
        <div class="field">
          <label class="field-label">ประเภท</label>
          <select class="input" name="category">
            ${SCHEDULE_CATS.map((cat) => `<option value="${esc(cat)}" ${(item?.category || 'ส่งงาน') === cat ? 'selected' : ''}>${esc(cat)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid-2">
        <div class="field">
          <label class="field-label">รายวิชาที่เกี่ยวข้อง</label>
          <select class="input" name="course_id">
            <option value="">-- ทุกรายวิชา --</option>
            ${state.data.courses.map((c) => `<option value="${esc(c.id)}" ${String(item?.course_id) === String(c.id) ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label class="field-label">ลิงก์ที่เกี่ยวข้อง (ไม่บังคับ)</label>
          <input class="input" name="link_url" value="${esc(item?.link_url || '')}" placeholder="#lessons?course=cs_civic หรือ https://..." />
        </div>
      </div>
      <div class="field">
        <label class="field-label">หมายเหตุสั้น ๆ</label>
        <textarea class="input" name="note" style="min-height:74px;" placeholder="รายละเอียดเพิ่มเติม เช่น แนวข้อสอบ หรือช่องทางส่งงาน">${esc(item?.note || '')}</textarea>
      </div>
      <label class="switch">
        <input type="checkbox" name="is_active" ${item ? (item.is_active !== false ? 'checked' : '') : 'checked'} />
        <span class="switch-ui"></span>แสดงบนหน้าแรก
      </label>
      <div class="row" style="justify-content:flex-end;margin-top:8px;">
        <button type="button" class="btn" data-close-modal>ยกเลิก</button>
        <button type="submit" class="btn primary">${isEdit ? 'บันทึกการแก้ไข' : 'เพิ่มกำหนดการ'}</button>
      </div>
    </form>
  `, {
    onMount: (m) => {
      m.querySelector('#sc-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rec = {
          id: item?.id || uid('sc'),
          title: String(fd.get('title') || '').trim(),
          course_id: String(fd.get('course_id') || ''),
          due_date: String(fd.get('due_date') || '').trim(),
          category: String(fd.get('category') || 'ส่งงาน').trim(),
          note: String(fd.get('note') || '').trim(),
          link_url: sanitizeUrl(fd.get('link_url'), ''),
          is_active: fd.get('is_active') === 'on',
          created_at: item?.created_at || Date.now(),
        };
        if (!Array.isArray(state.data.schedules)) state.data.schedules = [];
        if (isEdit) state.data.schedules = state.data.schedules.map((x) => (x.id === rec.id ? rec : x));
        else state.data.schedules.push(rec);
        saveLocal();
        closeModal();
        toast(isEdit ? 'บันทึกกำหนดการแล้ว' : 'เพิ่มกำหนดการใหม่แล้ว');
        render();
        await gasPost('upsertSchedule', rec);
      });
    },
  });
}

/* 4. Admin Announcements */
function renderAdminAnnouncements(el) {
  el.innerHTML = `
    <div class="stack-sm">
      <div class="row-between">
        <div><h3>จัดการแถบประกาศด้านล่าง</h3><p class="muted sm">ข้อความประกาศที่เปิดใช้งานจะแสดงบนแถบ "ประกาศ" หน้าแรก</p></div>
        <button type="button" class="btn primary" id="btn-add-an">${ic('plus', 'ic-sm')} เพิ่มประกาศ</button>
      </div>
      ${state.data.announcements.map((a) => `
        <div class="st-row">
          <div class="flex1">
            <div class="row-wrap" style="gap:6px;margin-bottom:4px;">
              ${a.is_pinned ? `<span class="badge warn">ปักหมุด</span>` : ''}
              <span class="badge pri">${esc(a.tag || 'ประกาศ')}</span>
              <b>${esc(a.title)}</b>
            </div>
            <div class="muted sm">${esc(a.body || '')} · ${fmtDate(a.created_at)}</div>
          </div>
          <div class="row">
            <button type="button" class="btn sm" data-edit-an="${esc(a.id)}">${ic('edit', 'ic-sm')} แก้ไข</button>
            <button type="button" class="btn sm danger" data-del-an="${esc(a.id)}">${ic('trash', 'ic-sm')}</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
  el.querySelector('#btn-add-an').addEventListener('click', () => openAnnFormModal(null));
  el.querySelectorAll('[data-edit-an]').forEach((b) => b.addEventListener('click', () => openAnnFormModal(state.data.announcements.find((x) => x.id === b.dataset.editAn))));
  el.querySelectorAll('[data-del-an]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('ยืนยันการลบประกาศนี้?')) return;
    const id = b.dataset.delAn;
    state.data.announcements = state.data.announcements.filter((x) => x.id !== id);
    saveLocal();
    toast('ลบประกาศแล้ว');
    render();
    await gasPost('deleteAnnouncement', { id });
  }));
}

function openAnnFormModal(item) {
  const isEdit = Boolean(item);
  openModal(isEdit ? 'แก้ไขประกาศ' : 'เพิ่มประกาศใหม่', `
    <form id="an-form" class="stack-sm">
      <div class="field"><label class="field-label">หัวข้อประกาศ *</label><input class="input" name="title" required value="${esc(item?.title || '')}" /></div>
      <div class="field"><label class="field-label">รายละเอียดเต็ม</label><textarea class="input" name="body">${esc(item?.body || '')}</textarea></div>
      <div class="grid-2">
        <div class="field"><label class="field-label">ป้ายกำกับ</label><input class="input" name="tag" value="${esc(item?.tag || 'ประกาศ')}" /></div>
        <div class="field"><label class="field-label">ลิงก์เกี่ยวข้อง (ถ้ามี)</label><input class="input" name="link_url" value="${esc(item?.link_url || '')}" placeholder="#courses หรือ https://..." /></div>
      </div>
      <div class="row-wrap" style="gap:18px;">
        <label class="switch"><input type="checkbox" name="is_pinned" ${item?.is_pinned ? 'checked' : ''} /><span class="switch-ui"></span>ปักหมุดขึ้นอันแรก</label>
        <label class="switch"><input type="checkbox" name="is_active" ${item ? (item.is_active !== false ? 'checked' : '') : 'checked'} /><span class="switch-ui"></span>แสดงผล</label>
      </div>
      <div class="row" style="justify-content:flex-end;margin-top:8px;">
        <button type="button" class="btn" data-close-modal>ยกเลิก</button>
        <button type="submit" class="btn primary">${isEdit ? 'บันทึก' : 'เผยแพร่ประกาศ'}</button>
      </div>
    </form>
  `, {
    onMount: (m) => {
      m.querySelector('#an-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rec = {
          id: item?.id || uid('an'),
          title: String(fd.get('title') || '').trim(),
          body: String(fd.get('body') || '').trim(),
          tag: String(fd.get('tag') || 'ประกาศ').trim(),
          link_url: sanitizeUrl(fd.get('link_url'), ''),
          is_pinned: fd.get('is_pinned') === 'on',
          is_active: fd.get('is_active') === 'on',
          created_at: item?.created_at || Date.now(),
        };
        if (isEdit) state.data.announcements = state.data.announcements.map((x) => (x.id === rec.id ? rec : x));
        else state.data.announcements.unshift(rec);
        saveLocal();
        closeModal();
        toast(isEdit ? 'แก้ไขประกาศแล้ว' : 'เผยแพร่ประกาศแล้ว');
        render();
        await gasPost('upsertAnnouncement', rec);
      });
    },
  });
}

/* 5. Admin Settings & Google Apps Script */
function renderAdminSettings(el) {
  const s = state.data.settings;
  const stats = getStats();
  const activePal = ['mist', 'sky', 'mint'].includes(s.palette) ? s.palette : 'mist';

  el.innerHTML = `
    <div class="stack">
      <div class="card card-pad stack-sm" style="border-color:rgba(68,131,163,.25);">
        <div class="row-between">
          <div>
            <h3 style="display:flex;align-items:center;gap:8px;">${ic('sheet')} เชื่อมต่อ Google Sheets (Apps Script v3)</h3>
            <p class="muted sm">ซิงก์รูปแบนเนอร์ รายวิชา เนื้อหา สไลด์ วิดีโอ ใบงาน แบบทดสอบ และกำหนดการสอบแบบเรียลไทม์ทุกเครื่อง ฟรี 100%</p>
          </div>
          <span class="badge ${state.gasUrl ? 'ok' : 'warn'}">${state.gasUrl ? 'ตั้งค่า URL แล้ว' : 'ยังไม่เชื่อมต่อ'}</span>
        </div>

        <div class="field">
          <label class="field-label">Web App URL ของ Google Apps Script (ลงท้ายด้วย /exec)</label>
          <div class="row-wrap">
            <input class="input flex1" id="gas-url-inp" value="${esc(state.gasUrl)}" placeholder="https://script.google.com/macros/s/.../exec" />
            <button type="button" class="btn primary" id="btn-save-gas">บันทึกและเชื่อมต่อ</button>
          </div>
        </div>

        <div class="row-wrap" style="gap:8px;">
          <button type="button" class="btn sm soft" id="btn-copy-gas">${ic('copy', 'ic-sm')} คัดลอกโค้ด Apps Script v3</button>
          <button type="button" class="btn sm" id="btn-sync-gas" ${state.gasUrl ? '' : 'disabled'}>${ic('refresh', 'ic-sm')} ซิงก์ข้อมูลทันที</button>
          <button type="button" class="btn sm" id="btn-qr-adm">${ic('qr', 'ic-sm')} QR ลิงก์เว็บพร้อมเชื่อมต่อ</button>
        </div>

        <div style="background:var(--surface-2);border:1px solid var(--line);border-radius:14px;padding:13px 15px;font-size:13px;color:var(--ink-2);line-height:1.65;">
          <b>วิธีติดตั้ง Google Apps Script v3 (ทำครั้งเดียว 2 นาที):</b><br/>
          1. กดปุ่ม <b>คัดลอกโค้ด Apps Script v3</b> ด้านบน<br/>
          2. เปิด Google Sheet ใหม่ → เมนู <b>ส่วนขยาย (Extensions) → Apps Script</b> → ลบโค้ดเดิมแล้ววางลงไป กดบันทึก<br/>
          3. กด <b>ทำให้ใช้งานได้ (Deploy) → รายการใหม่ (New deployment) → เว็บแอป (Web app)</b><br/>
          4. ตั้งค่า Execute as: <b>ฉัน (Me)</b> และ Who has access: <b>ทุกคน (Anyone)</b> → กด Deploy แล้วคัดลอก URL (<code>/exec</code>) มาวางด้านบน หรือส่ง URL มาให้ฝังถาวรใน <code>DEFAULT_GAS_URL</code> เพื่อให้เครื่องนักเรียนทุกคนซิงก์อัตโนมัติครับ
        </div>
      </div>

      <form id="set-form" class="card card-pad stack-sm">
        <h3>โทนสีและข้อมูลหน้าเว็บไซต์</h3>
        <div class="field">
          <label class="field-label">ธีมสีสบายตา</label>
          <div class="palette-picker">
            ${PALETTES.map((p) => `
              <button type="button" class="pal-opt ${activePal === p.id ? 'active' : ''}" data-pick-pal="${p.id}">
                <span class="pal-dot" style="background:${p.color};"></span>
                <span>${p.label}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="grid-2">
          <div class="field"><label class="field-label">ชื่อเว็บไซต์</label><input class="input" name="site_name" value="${esc(s.site_name)}" /></div>
          <div class="field"><label class="field-label">คำโปรยใต้ชื่อเว็บ</label><input class="input" name="site_subtitle" value="${esc(s.site_subtitle)}" /></div>
        </div>
        <div class="grid-2">
          <div class="field">
            <label class="field-label">รูปโลโก้ (ไม่บังคับ)</label>
            <div class="row">
              <input class="input flex1" name="logo_url" id="logo-url-inp" value="${esc(s.logo_url || '')}" placeholder="วาง URL หรืออัปโหลด" />
              <label class="btn sm soft" style="cursor:pointer;">${ic('upload', 'ic-sm')}<input type="file" id="logo-file" accept="image/*" hidden /></label>
            </div>
          </div>
          <div class="field">
            <label class="field-label">ยอดนักเรียนตั้งต้น (+ สมัคร ${stats.regStudents} = ${stats.studentsCount} คน)</label>
            <input class="input" type="number" min="0" name="student_base_count" value="${esc(s.student_base_count || '0')}" />
          </div>
        </div>

        <hr style="border:0;border-top:1px solid var(--line);margin:6px 0;" />
        <h3>ข้อมูลคุณครูและช่องทางการติดต่อ</h3>
        <div class="grid-2">
          <div class="field"><label class="field-label">ชื่อคุณครู</label><input class="input" name="teacher_name" value="${esc(s.teacher_name)}" /></div>
          <div class="field"><label class="field-label">ตำแหน่ง / กลุ่มสาระฯ</label><input class="input" name="teacher_role" value="${esc(s.teacher_role)}" /></div>
        </div>
        <div class="field"><label class="field-label">แนะนำตัวคุณครู</label><textarea class="input" name="teacher_bio" style="min-height:80px;">${esc(s.teacher_bio)}</textarea></div>
        <div class="grid-2">
          <div class="field"><label class="field-label">LINE ID</label><input class="input" name="contact_line" value="${esc(s.contact_line)}" /></div>
          <div class="field"><label class="field-label">ลิงก์ LINE</label><input class="input" name="contact_line_url" value="${esc(s.contact_line_url)}" /></div>
          <div class="field"><label class="field-label">ชื่อ Facebook</label><input class="input" name="contact_facebook" value="${esc(s.contact_facebook)}" /></div>
          <div class="field"><label class="field-label">ลิงก์ Facebook</label><input class="input" name="contact_facebook_url" value="${esc(s.contact_facebook_url)}" /></div>
          <div class="field"><label class="field-label">อีเมล</label><input class="input" name="contact_email" value="${esc(s.contact_email)}" /></div>
          <div class="field"><label class="field-label">เบอร์โทรศัพท์</label><input class="input" name="contact_phone" value="${esc(s.contact_phone)}" /></div>
          <div class="field"><label class="field-label">ห้องพักครู</label><input class="input" name="contact_office" value="${esc(s.contact_office)}" /></div>
          <div class="field"><label class="field-label">เวลาให้คำปรึกษา</label><input class="input" name="contact_hours" value="${esc(s.contact_hours)}" /></div>
        </div>
        <div class="row" style="justify-content:flex-end;margin-top:6px;">
          <button type="submit" class="btn primary">บันทึกการตั้งค่าทั้งหมด</button>
        </div>
      </form>

      <div class="grid-2">
        <div class="card card-pad stack-sm">
          <h3>สำรอง / กู้คืนข้อมูล (.json)</h3>
          <p class="muted sm">ดาวน์โหลดข้อมูลทั้งหมดเก็บไว้เป็นไฟล์สำรอง หรือกู้คืนลงเครื่องใหม่</p>
          <div class="row-wrap">
            <button type="button" class="btn sm" id="btn-export-json">${ic('download', 'ic-sm')} ส่งออกไฟล์สำรอง</button>
            <label class="btn sm soft" style="cursor:pointer;">${ic('upload', 'ic-sm')} กู้คืนจากไฟล์<input type="file" id="import-json" accept="application/json" hidden /></label>
          </div>
        </div>
        <form id="pw-form" class="card card-pad stack-sm">
          <h3>เปลี่ยนรหัสผ่านคุณครู</h3>
          <input class="input" type="password" name="new_password" required minlength="6" placeholder="รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)" />
          <button type="submit" class="btn sm primary" style="width:fit-content;">บันทึกรหัสผ่านใหม่</button>
        </form>
      </div>
    </div>
  `;

  el.querySelector('#btn-save-gas').addEventListener('click', async () => {
    const val = el.querySelector('#gas-url-inp').value.trim();
    state.gasUrl = val;
    if (val) localStorage.setItem(GAS_URL_KEY, val);
    else localStorage.removeItem(GAS_URL_KEY);
    if (val) await syncFromGas(false);
    else { setSyncUi('local', 'โหมดเครื่องนี้'); toast('ยกเลิกการเชื่อมต่อ Google Sheets แล้ว'); render(); }
  });
  el.querySelector('#btn-sync-gas')?.addEventListener('click', () => syncFromGas(false));
  el.querySelector('#btn-qr-adm')?.addEventListener('click', () => openQrModal());
  el.querySelector('#btn-copy-gas').addEventListener('click', async () => {
    try {
      const code = await (await fetch('./apps-script/Code.gs')).text();
      await navigator.clipboard.writeText(code);
      toast('คัดลอกโค้ด Apps Script v3 เรียบร้อยแล้ว!');
    } catch {
      toast('กรุณาเปิดไฟล์ apps-script/Code.gs จาก GitHub เพื่อคัดลอกโค้ด', 'err');
    }
  });

  el.querySelectorAll('[data-pick-pal]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.data.settings.palette = btn.dataset.pickPal;
      applyPalette();
      saveLocal();
      render();
      await gasPost('saveSettings', state.data.settings);
    });
  });

  el.querySelector('#logo-file').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      el.querySelector('#logo-url-inp').value = await compressImageFile(f, 240, 24000);
      toast('อัปโหลดโลโก้เรียบร้อยแล้ว กดบันทึกการตั้งค่าเพื่อใช้งาน');
    } catch (err) { toast(err.message, 'err'); }
  });

  el.querySelector('#set-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const entries = Object.fromEntries(new FormData(e.target).entries());
    state.data.settings = { ...state.data.settings, ...entries };
    saveLocal();
    toast('บันทึกการตั้งค่าทั้งหมดเรียบร้อยแล้ว');
    render();
    await gasPost('saveSettings', state.data.settings);
  });

  el.querySelector('#btn-export-json').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `teacher-portal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    toast('ดาวน์โหลดไฟล์สำรองข้อมูลแล้ว');
  });

  el.querySelector('#import-json').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      if (!parsed.settings || !Array.isArray(parsed.banners)) throw new Error('รูปแบบไฟล์ไม่ถูกต้อง');
      if (!Array.isArray(parsed.schedules)) parsed.schedules = [];
      state.data = parsed;
      saveLocal();
      applyPalette();
      toast('กู้คืนข้อมูลเรียบร้อยแล้ว');
      render();
    } catch (err) { toast(err.message, 'err'); }
  });

  el.querySelector('#pw-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const np = String(new FormData(e.target).get('new_password') || '');
    if (np.length < 6) return toast('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', 'err');
    const hash = await sha256Hex(np);
    state.user.pass_hash = hash;
    state.data.users = state.data.users.map((u) => (u.id === state.user.id ? state.user : u));
    saveLocal();
    e.target.reset();
    toast('เปลี่ยนรหัสผ่านสำเร็จ');
    await gasPost('upsertUser', state.user);
  });
}

/* 6. Admin Messages */
function renderAdminMessages(el) {
  el.innerHTML = `
    <div class="stack-sm">
      <h3>กล่องข้อความจากนักเรียน / ผู้ติดต่อ</h3>
      ${state.data.messages.length ? state.data.messages.map((m) => `
        <div class="st-row" style="align-items:flex-start;">
          <div class="flex1">
            <div class="row-wrap" style="gap:6px;margin-bottom:4px;">
              ${m.is_read ? `<span class="badge">อ่านแล้ว</span>` : `<span class="badge pri">ใหม่</span>`}
              <b>${esc(m.subject)}</b>
              <span class="muted sm">จาก ${esc(m.sender_name)} ${m.sender_contact ? `(${esc(m.sender_contact)})` : ''} · ${fmtDate(m.created_at)}</span>
            </div>
            <p style="font-size:14px;color:var(--ink-2);white-space:pre-wrap;">${esc(m.body)}</p>
          </div>
          <div class="row">
            ${!m.is_read ? `<button type="button" class="btn sm soft" data-read-msg="${esc(m.id)}">อ่านแล้ว</button>` : ''}
            <button type="button" class="btn sm danger" data-del-msg="${esc(m.id)}">${ic('trash', 'ic-sm')}</button>
          </div>
        </div>
      `).join('') : `<div class="empty-box">ยังไม่มีข้อความติดต่อเข้ามา</div>`}
    </div>
  `;
  el.querySelectorAll('[data-read-msg]').forEach((b) => b.addEventListener('click', async () => {
    const id = b.dataset.readMsg;
    state.data.messages = state.data.messages.map((m) => (m.id === id ? { ...m, is_read: true } : m));
    saveLocal();
    render();
    await gasPost('markMessageRead', { id });
  }));
  el.querySelectorAll('[data-del-msg]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('ลบข้อความนี้?')) return;
    const id = b.dataset.delMsg;
    state.data.messages = state.data.messages.filter((m) => m.id !== id);
    saveLocal();
    toast('ลบข้อความแล้ว');
    render();
    await gasPost('deleteMessage', { id });
  }));
}

/* 7. Admin Users */
function renderAdminUsers(el) {
  el.innerHTML = `
    <div class="stack-sm">
      <h3>รายชื่อบัญชีผู้ใช้งาน (${state.data.users.length} บัญชี)</h3>
      ${state.data.users.map((u) => `
        <div class="st-row">
          <span class="staff-av" style="width:36px;height:36px;font-size:14px;">${esc((u.display_name || '?')[0])}</span>
          <div class="flex1">
            <div class="row-wrap" style="gap:6px;">
              <b>${esc(u.display_name)}</b>
              <span class="badge ${u.role === 'admin' ? 'pri' : ''}">${u.role === 'admin' ? 'คุณครู / แอดมิน' : 'นักเรียน'}</span>
              ${u.classroom ? `<span class="badge">${esc(u.classroom)}</span>` : ''}
            </div>
            <div class="muted sm">@${esc(u.username)} ${u.email ? `· ${esc(u.email)}` : ''} · ${fmtDate(u.created_at)}</div>
          </div>
          ${u.id !== state.user.id ? `<button type="button" class="btn sm danger" data-del-u="${esc(u.id)}">${ic('trash', 'ic-sm')} ลบ</button>` : ''}
        </div>
      `).join('')}
    </div>
  `;
  el.querySelectorAll('[data-del-u]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('ยืนยันการลบบัญชีนี้?')) return;
    const id = b.dataset.delU;
    state.data.users = state.data.users.filter((u) => u.id !== id);
    saveLocal();
    toast('ลบบัญชีผู้ใช้แล้ว');
    render();
    await gasPost('deleteUser', { id });
  }));
}

/* ───────────────────────── Bootstrap ───────────────────────── */
window.addEventListener('hashchange', () => {
  parseHash();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
window.addEventListener('resize', () => requestAnimationFrame(positionNavSlider));
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  state.deferredInstallPrompt = e;
  if (state.data) render();
});

async function init() {
  loadUiPrefs();

  const params = new URLSearchParams(window.location.search);
  const apiParam = (params.get('api') || '').trim();
  if (apiParam && /^https:\/\/script\.google\.com\//i.test(apiParam)) {
    localStorage.setItem(GAS_URL_KEY, apiParam);
  }
  state.gasUrl = (localStorage.getItem(GAS_URL_KEY) || DEFAULT_GAS_URL || '').trim();

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && saved.settings && Array.isArray(saved.banners)) {
      if (!Array.isArray(saved.schedules)) saved.schedules = [];
      const migrated = upgradeLegacyHeroBanners(saved.banners);
      saved.banners = migrated.banners;
      state.data = saved;
      if (migrated.changed) saveLocal();
    } else {
      const defaults = await createDefaultData();
      const prev = JSON.parse(localStorage.getItem(PREV_STORAGE_KEY) || 'null');
      if (prev && prev.settings && Array.isArray(prev.banners)) {
        state.data = { ...defaults, ...prev, schedules: Array.isArray(prev.schedules) ? prev.schedules : defaults.schedules };
      } else {
        state.data = defaults;
      }
      saveLocal();
    }
  } catch {
    state.data = await createDefaultData();
    saveLocal();
  }

  loadSession();
  applyUiPrefs();
  parseHash();
  render();

  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  if (state.gasUrl) {
    syncFromGas(true);
  }
}

init();
