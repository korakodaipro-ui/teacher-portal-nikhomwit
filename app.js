import { qrcode } from './lib/qrcode.mjs';

/* ═══════════════════════════════════════════════════════════════════════
   Teacher Portal — GitHub Pages + Google Apps Script 2-Way Sync
   UI Crafted with Nurse Room Nikhomwit (21st.dev Zinc-Emerald) DNA
   ═══════════════════════════════════════════════════════════════════════ */

const STORAGE_KEY = 'tp_portal_state_v1';
const GAS_URL_KEY = 'tp_gas_url_v1';
const SESSION_KEY = 'tp_session_v1';

const BG_THEMES = [
  { id: 'skymint', label: 'ฟ้า-เขียวมิ้นต์ (Sky Mint · แนะนำ)' },
  { id: 'sky', label: 'ฟ้าทะเลสดใส (Ocean Sky)' },
  { id: 'mint', label: 'เขียวมิ้นต์ละมุน (Fresh Mint)' },
  { id: 'indigo', label: 'ฟ้าคราม-มิ้นต์ (Cool Breeze)' },
  { id: 'amber', label: 'ฟ้า-มิ้นต์-ทองอบอุ่น (Sunny Mint)' },
];

const PALETTES = [
  { id: 'skymint', label: 'ฟ้า-เขียวมิ้นต์ (แนะนำ)', color: 'linear-gradient(135deg,#0ea5e9,#06b6d4,#10b981)' },
  { id: 'sky', label: 'ฟ้าพาสเทลสดใส', color: 'linear-gradient(135deg,#38bdf8,#0ea5e9,#0284c7)' },
  { id: 'mint', label: 'เขียวมิ้นต์ละมุน', color: 'linear-gradient(135deg,#2dd4bf,#10b981,#059669)' },
];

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

function sanitizeUrl(raw, fallback = '') {
  const v = String(raw || '').trim();
  if (!v) return fallback;
  if (v.startsWith('#') || v.startsWith('/') || v.startsWith('data:image/')) return v;
  try {
    const u = new URL(v);
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.toString();
  } catch { /* ignore */ }
  return fallback;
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
      palette: 'skymint',
      site_name: 'ห้องเรียนออนไลน์คุณครู',
      site_subtitle: 'ศูนย์รวมรายวิชา เนื้อหา และลิงก์ห้องเรียน',
      logo_text: 'ครู',
      logo_url: '',
      teacher_name: 'คุณครูตัวอย่าง (แก้ไขได้ในหลังบ้าน)',
      teacher_role: 'ครูผู้สอนประจำรายวิชา',
      teacher_bio: 'ยินดีต้อนรับนักเรียนทุกคนเข้าสู่พื้นที่การเรียนรู้ออนไลน์ สามารถคลิกที่แบนเนอร์ด้านบนเพื่อเข้าสู่ระบบห้องเรียน หรือเลือกดูรายวิชาและเนื้อหาประกอบการเรียนได้ตลอด 24 ชั่วโมง',
      student_base_count: '240',
      contact_line: '@teacher-demo',
      contact_line_url: 'https://line.me',
      contact_facebook: 'ห้องเรียนออนไลน์คุณครู',
      contact_facebook_url: 'https://facebook.com',
      contact_email: 'teacher@school.ac.th',
      contact_phone: '02-000-0000',
      contact_office: 'ห้องพักครู อาคาร 1 ชั้น 2',
      contact_hours: 'จันทร์ – ศุกร์ เวลา 08:30 – 16:30 น.',
    },
    banners: [
      {
        id: 'bn_1',
        title: 'ยินดีต้อนรับสู่เว็บไซต์ห้องเรียนคุณครู',
        subtitle: 'ศูนย์รวมรายวิชา เอกสารประกอบการเรียน และทางเข้าห้องเรียนออนไลน์ คลิกที่แบนเนอร์นี้เพื่อดูรายวิชาทั้งหมดได้ทันที',
        badge: 'แบนเนอร์หลัก · กดไปต่อได้',
        cta_label: 'เข้าสู่หน้ารายวิชา',
        link_url: '#courses',
        open_new_tab: false,
        image_url: '',
        theme: 'skymint',
        sort_order: 1,
        is_active: true,
      },
      {
        id: 'bn_2',
        title: 'เข้าสู่ห้องเรียนออนไลน์ / ระบบส่งงาน',
        subtitle: 'คุณครูสามารถตั้งค่าแบนเนอร์นี้ให้ลิงก์ตรงไปยังเว็บห้องเรียนที่มีอยู่แล้ว Google Classroom หรือฟอร์มส่งงานได้จากระบบหลังบ้าน',
        badge: 'ลิงก์ห้องเรียนภายนอก',
        cta_label: 'เปิดคลังเนื้อหา',
        link_url: '#lessons',
        open_new_tab: false,
        image_url: '',
        theme: 'sky',
        sort_order: 2,
        is_active: true,
      },
      {
        id: 'bn_3',
        title: 'รวมสรุปเนื้อหา ใบงาน และสื่อการสอนอัปเดตล่าสุด',
        subtitle: 'ดาวน์โหลดเอกสารประกอบการเรียน ดูคลิปทบทวนบทเรียน และเตรียมตัวก่อนสอบได้ครบในที่เดียว รองรับทั้งมือถือและคอมพิวเตอร์',
        badge: 'อัปเดตใหม่',
        cta_label: 'ดูเนื้อหาทั้งหมด',
        link_url: '#lessons',
        open_new_tab: false,
        image_url: '',
        theme: 'mint',
        sort_order: 3,
        is_active: true,
      },
    ],
    courses: [
      {
        id: 'cs_1', code: 'ว001', title: 'รายวิชาพื้นฐาน (ตัวอย่างที่ 1)', level: 'มัธยมศึกษาตอนต้น',
        category: 'วิชาพื้นฐาน', description: 'ปูพื้นฐานความเข้าใจหลักการสำคัญ พร้อมแบบฝึกหัดท้ายบทและใบงานออนไลน์ครบทุกหน่วยการเรียนรู้',
        link_url: '', open_new_tab: false, image_url: '', theme: 'emerald', sort_order: 1, is_active: true,
      },
      {
        id: 'cs_2', code: 'ว002', title: 'รายวิชาเพิ่มเติม (ตัวอย่างที่ 2)', level: 'มัธยมศึกษาตอนปลาย',
        category: 'วิชาเพิ่มเติม', description: 'เจาะลึกเนื้อหาขั้นสูง กรณีศึกษา และโครงงานปฏิบัติจริง สามารถแนบลิงก์เข้าห้องเรียนภายนอกได้',
        link_url: '', open_new_tab: false, image_url: '', theme: 'sky', sort_order: 2, is_active: true,
      },
      {
        id: 'cs_3', code: 'ก003', title: 'กิจกรรมพัฒนาผู้เรียน / ปฏิบัติการ', level: 'ทุกระดับชั้น',
        category: 'กิจกรรม', description: 'รวมคู่มือการฝึกปฏิบัติ ชิ้นงานตัวอย่าง เกณฑ์การให้คะแนน และตารางนัดหมายส่งงานประจำภาคเรียน',
        link_url: '', open_new_tab: false, image_url: '', theme: 'indigo', sort_order: 3, is_active: true,
      },
      {
        id: 'cs_4', code: 'ส004', title: 'คลังข้อสอบและสรุปทบทวนก่อนสอบ', level: 'ทุกระดับชั้น',
        category: 'ทบทวนสอบ', description: 'สรุปประเด็นสำคัญ แนวข้อสอบกลางภาค-ปลายภาค และคลิปอธิบายเพิ่มเติมสำหรับนักเรียน',
        link_url: '', open_new_tab: false, image_url: '', theme: 'amber', sort_order: 4, is_active: true,
      },
    ],
    lessons: [
      {
        id: 'ls_1', course_id: 'cs_1', title: 'หน่วยที่ 1: ปฐมนิเทศและพื้นฐานสำคัญของรายวิชา',
        summary: 'แนะนำโครงสร้างรายวิชา เกณฑ์การเก็บคะแนน แนวทางการส่งงาน และพื้นฐานที่ต้องรู้ก่อนเริ่มเรียน',
        content: '1. ภาพรวมตลอดภาคเรียน\n- สัดส่วนคะแนนเก็บระหว่างภาค 70 คะแนน และสอบปลายภาค 30 คะแนน\n- ช่องทางการส่งงานและการติดตามผลคะแนน\n\n2. สิ่งที่นักเรียนต้องเตรียม\n- บัญชีผู้ใช้งานสำหรับเข้าสู่ระบบ\n- สมุดบันทึกและเอกสารประกอบการเรียนหน่วยที่ 1\n\nหมายเหตุ: คุณครูสามารถแก้ไขข้อความนี้หรือแนบลิงก์ Google Drive / YouTube / PDF ได้จากหน้าหลังบ้าน',
        resource_url: 'https://drive.google.com', resource_label: 'เปิดเอกสารประกอบการเรียน (ตัวอย่าง)',
        duration: '20 นาที', is_published: true, created_at: now,
      },
      {
        id: 'ls_2', course_id: 'cs_1', title: 'หน่วยที่ 2: หลักการและแบบฝึกหัดประยุกต์',
        summary: 'ตัวอย่างการนำความรู้ไปประยุกต์ใช้ในสถานการณ์จริง พร้อมใบงานฝึกทักษะ',
        content: 'ประเด็นสำคัญในหน่วยที่ 2:\n- การวิเคราะห์โจทย์และขั้นตอนการแก้ปัญหาอย่างเป็นระบบ\n- ตัวอย่างประกอบ 3 กรณีศึกษา\n- แบบฝึกหัดทบทวนท้ายบท (ส่งภายในสัปดาห์หน้า)',
        resource_url: '', resource_label: 'เปิดใบงาน', duration: '35 นาที', is_published: true, created_at: now - 3600000,
      },
      {
        id: 'ls_3', course_id: 'cs_2', title: 'บทที่ 1: แนวคิดขั้นสูงและการออกแบบโครงงาน',
        summary: 'แนวทางการวางแผนโครงงาน การแบ่งหน้าที่ และการนำเสนอผลงานให้โดดเด่น',
        content: 'ขั้นตอนการทำโครงงานประจำภาคเรียน:\n1. เลือกหัวข้อที่สนใจและปรึกษาครูผู้สอน\n2. วางแผนการดำเนินงานและกำหนดระยะเวลา\n3. จัดทำชิ้นงานและบันทึกความก้าวหน้า\n4. นำเสนอผลงานหน้าชั้นเรียน',
        resource_url: '', resource_label: 'ดูตัวอย่างโครงงาน', duration: '45 นาที', is_published: true, created_at: now - 7200000,
      },
      {
        id: 'ls_4', course_id: 'cs_2', title: 'บทที่ 2: เทคนิคการวิเคราะห์และสรุปผล',
        summary: 'วิธีจัดทำรายงานสรุปผลและการอ้างอิงแหล่งข้อมูลอย่างถูกต้อง',
        content: 'เนื้อหาประกอบด้วย:\n- รูปแบบการเขียนรายงานสรุปผล\n- การสร้างตารางและกราฟประกอบ\n- ตัวอย่างการอ้างอิงแหล่งข้อมูลมาตรฐาน',
        resource_url: '', resource_label: 'ดาวน์โหลดเทมเพลต', duration: '30 นาที', is_published: true, created_at: now - 10800000,
      },
      {
        id: 'ls_5', course_id: 'cs_3', title: 'คู่มือการฝึกปฏิบัติและการส่งชิ้นงาน',
        summary: 'รายละเอียดเกณฑ์การประเมินชิ้นงาน (Rubric) และขั้นตอนการส่งผลงาน',
        content: 'เกณฑ์การประเมินชิ้นงาน (20 คะแนน):\n- ความถูกต้องครบถ้วนของเนื้อหา (10 คะแนน)\n- ความคิดสร้างสรรค์และการนำเสนอ (5 คะแนน)\n- ความตรงต่อเวลาและความรับผิดชอบ (5 คะแนน)',
        resource_url: '', resource_label: 'ดูเกณฑ์คะแนน', duration: '15 นาที', is_published: true, created_at: now - 14400000,
      },
      {
        id: 'ls_6', course_id: 'cs_4', title: 'สรุปเนื้อหาก่อนสอบกลางภาค + แนวข้อสอบ',
        summary: 'ทบทวนหัวข้อที่ออกสอบบ่อย พร้อมคำแนะนำการเตรียมตัวสอบอย่างมั่นใจ',
        content: 'หัวข้อสำคัญที่ควรทบทวน:\n- หน่วยที่ 1 และหน่วยที่ 2 (เน้นความเข้าใจและการประยุกต์)\n- คำศัพท์และหลักการสำคัญท้ายบท\n- ลองทำแบบฝึกหัดทบทวนอย่างน้อย 1 รอบก่อนวันสอบ',
        resource_url: '', resource_label: 'เปิดแนวข้อสอบ', duration: '25 นาที', is_published: true, created_at: now - 18000000,
      },
    ],
    announcements: [
      {
        id: 'an_1',
        title: 'ยินดีต้อนรับเปิดภาคเรียนใหม่! นักเรียนสามารถสมัครสมาชิกและตรวจสอบรายวิชาได้แล้ววันนี้',
        body: 'ขอให้นักเรียนทุกคนเข้าตรวจสอบรายวิชาและดาวน์โหลดเอกสารประกอบการเรียนในเมนู "เนื้อหา" หากมีข้อสงสัยสามารถทักหาคุณครูได้ทางเมนู "ติดต่อ"',
        tag: 'ประกาศสำคัญ', link_url: '#courses', is_pinned: true, is_active: true, created_at: now,
      },
      {
        id: 'an_2',
        title: 'อัปเดตคลังเนื้อหาและแบบฝึกหัดใหม่ครบทุกหน่วยการเรียนรู้แล้ว',
        body: 'นักเรียนสามารถคลิกเข้าไปอ่านสรุปบทเรียนและเปิดลิงก์เอกสารประกอบการเรียนได้ตลอด 24 ชั่วโมง',
        tag: 'อัปเดต', link_url: '#lessons', is_pinned: false, is_active: true, created_at: now - 3600000,
      },
      {
        id: 'an_3',
        title: 'เชื่อมต่อ Google Sheets ผ่าน Apps Script เพื่อซิงก์แบนเนอร์และรายวิชาแบบเรียลไทม์ทุกเครื่อง',
        body: 'ล็อกอินด้วยบัญชีคุณครู (teacher / teacher1234) แล้วไปที่ แอดมิน → ตั้งค่า & Google Sheets เพื่อวางลิงก์ Apps Script (/exec)',
        tag: 'แนะนำ', link_url: '', is_pinned: false, is_active: true, created_at: now - 7200000,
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
  syncStatus: 'local', // local | syncing | ok | err
  syncLabel: 'โหมดเครื่องนี้',
  route: 'home',
  adminTab: 'banners',
  slideIndex: 0,
  annIndex: 0,
  courseFilter: 'ทั้งหมด',
  courseSearch: '',
  lessonCourseFilter: '',
  lessonSearch: '',
};

let slideTimer = null;

function saveLocal() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data)); } catch { /* quota */ }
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
  const raw = state.data?.settings?.palette || 'skymint';
  const pal = raw === 'emerald' || raw === 'indigo' ? 'skymint' : raw;
  document.documentElement.setAttribute('data-palette', pal);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.content = pal === 'mint' ? '#10b981' : pal === 'sky' ? '#0284c7' : '#0ea5e9';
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
      // Brand new sheet -> seed our initial data up to Google Sheets
      await gasPost('seedAll', state.data);
      setSyncUi('ok', 'เชื่อมต่อแล้ว');
      if (!silent) toast('เชื่อมต่อและสร้างตารางเริ่มต้นใน Google Sheets แล้ว!');
      return true;
    }

    if (json.settings && Object.keys(json.settings).length) {
      state.data.settings = { ...state.data.settings, ...json.settings };
    }
    if (Array.isArray(json.banners)) state.data.banners = json.banners;
    if (Array.isArray(json.courses)) state.data.courses = json.courses;
    if (Array.isArray(json.lessons)) state.data.lessons = json.lessons;
    if (Array.isArray(json.announcements)) state.data.announcements = json.announcements;
    if (Array.isArray(json.users) && json.users.length) state.data.users = json.users;
    if (Array.isArray(json.messages)) state.data.messages = json.messages;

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

/* ───────────────────────── Derived Stats & Routing ───────────────────────── */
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

function parseHash() {
  const raw = (window.location.hash || '#home').replace(/^#/, '');
  const [pathPart, queryPart = ''] = raw.split('?');
  state.route = ['home', 'courses', 'lessons', 'contact', 'admin'].includes(pathPart) ? pathPart : 'home';
  const params = new URLSearchParams(queryPart);
  if (state.route === 'lessons' && params.get('course')) {
    state.lessonCourseFilter = params.get('course');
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
}

function render() {
  stopSlideTimer();
  const s = state.data.settings;
  const stats = getStats();
  const isAdmin = state.user?.role === 'admin';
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
        <div class="row-wrap" style="gap:14px;">
          <a href="#home" class="muted">หน้าหลัก</a>
          <a href="#courses" class="muted">รายวิชา</a>
          <a href="#lessons" class="muted">เนื้อหา</a>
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

  // Header Actions
  document.getElementById('btn-login')?.addEventListener('click', () => openAuthModal('login'));
  document.getElementById('btn-register')?.addEventListener('click', () => openAuthModal('register'));
  document.getElementById('btn-qr')?.addEventListener('click', openQrModal);
  document.getElementById('sync-pill')?.addEventListener('click', () => {
    if (state.gasUrl) syncFromGas(false);
    else if (isAdmin) { state.adminTab = 'settings'; window.location.hash = '#admin'; }
    else openAuthModal('login');
  });
  document.getElementById('btn-logout')?.addEventListener('click', () => {
    saveSession(null);
    toast('ออกจากระบบเรียบร้อยแล้ว');
    if (state.route === 'admin') window.location.hash = '#home';
    else render();
  });

  const view = document.getElementById('view-root');
  if (state.route === 'home') renderHome(view);
  else if (state.route === 'courses') renderCourses(view);
  else if (state.route === 'lessons') renderLessons(view);
  else if (state.route === 'contact') renderContact(view);
  else if (state.route === 'admin') renderAdmin(view);
}

/* ───────────────────────── HOME VIEW (Exact Wireframe + Nurse Room Craft) ───────────────────────── */
function renderHome(root) {
  const s = state.data.settings;
  const stats = getStats();
  const banners = state.data.banners
    .filter((b) => b.is_active !== false)
    .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  const courses = state.data.courses
    .filter((c) => c.is_active !== false)
    .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  const lessons = state.data.lessons
    .filter((l) => l.is_published !== false)
    .sort((a, b) => (Number(b.created_at) || 0) - (Number(a.created_at) || 0));
  const announcements = state.data.announcements
    .filter((a) => a.is_active !== false)
    .sort((a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0) || (Number(b.created_at) || 0) - (Number(a.created_at) || 0));

  if (state.slideIndex >= banners.length) state.slideIndex = 0;
  if (state.annIndex >= announcements.length) state.annIndex = 0;
  const activeAnn = announcements[state.annIndex] || null;

  root.innerHTML = `
    <div class="stack">

      <!-- 1. HERO CLICKABLE BANNER CAROUSEL -->
      <section class="hero-stage" id="hero-stage" aria-label="แบนเนอร์ประชาสัมพันธ์">
        ${banners.length ? `
          ${banners.length > 1 ? `<div class="hero-counter num" id="hero-counter">${state.slideIndex + 1} / ${banners.length}</div>` : ''}
          <div class="hero-track">
            ${banners.map((b, idx) => `
              <div class="hero-slide ${idx === state.slideIndex ? 'active' : ''} ${b.image_url ? 'has-image' : `bg-${esc(b.theme || 'emerald')}`}"
                   data-slide-idx="${idx}"
                   data-link="${esc(b.link_url || '#courses')}"
                   data-new-tab="${b.open_new_tab ? '1' : '0'}"
                   role="link" tabindex="${idx === state.slideIndex ? '0' : '-1'}"
                   style="${b.image_url ? `background-image:url('${esc(b.image_url)}')` : ''}">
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
              </div>
            `).join('')}
          </div>
          ${banners.length > 1 ? `
            <button type="button" class="hero-arrow prev" id="hero-prev" aria-label="ก่อนหน้า">${ic('chev-l')}</button>
            <button type="button" class="hero-arrow next" id="hero-next" aria-label="ถัดไป">${ic('chev-r')}</button>
            <div class="hero-dots" id="hero-dots">
              ${banners.map((_, i) => `<button type="button" class="hero-dot ${i === state.slideIndex ? 'active' : ''}" data-dot="${i}" aria-label="สไลด์ ${i + 1}"></button>`).join('')}
            </div>
            <div class="hero-progress running" id="hero-progress"></div>
          ` : ''}
        ` : `<div class="empty-box" style="margin:24px;">ยังไม่มีแบนเนอร์ กรุณาเพิ่มแบนเนอร์ในหน้าหลังบ้าน</div>`}
      </section>

      <!-- 2. FOUR BENTO SUMMARY / FEATURE CARDS (Exact Wireframe 4 Boxes) -->
      <section class="kpi-grid" aria-label="สรุปข้อมูลสำคัญ">
        <a href="#courses" class="kpi-card">
          <div class="kpi-top">
            <div class="kpi-icon c-pri">${ic('users', 'ic-lg')}</div>
            <span class="kpi-go">${ic('chev-r', 'ic-sm')}</span>
          </div>
          <div>
            <div class="kpi-label">นักเรียนทั้งหมด</div>
            <div class="kpi-val num">${fmtNum(stats.studentsCount)}<span>คน</span></div>
            <div class="kpi-sub">สมัครสมาชิกในระบบ ${fmtNum(stats.regStudents)} คน</div>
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
            <div class="kpi-sub">คลิกเพื่อเข้าดูรายวิชาทั้งหมด</div>
          </div>
        </a>

        <a href="#lessons" class="kpi-card">
          <div class="kpi-top">
            <div class="kpi-icon c-ind">${ic('book', 'ic-lg')}</div>
            <span class="kpi-go">${ic('chev-r', 'ic-sm')}</span>
          </div>
          <div>
            <div class="kpi-label">เนื้อหา</div>
            <div class="kpi-val num">${fmtNum(stats.lessonsCount)}<span>เนื้อหา</span></div>
            <div class="kpi-sub">สรุปบทเรียน เอกสาร และใบงาน</div>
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

      <!-- 3. FROSTED CAPSULE ANNOUNCEMENT BAR ( | ประกาศ | ... ) -->
      <section class="announce-bar" aria-label="แถบประกาศ">
        <div class="announce-pill">
          <span class="live-dot"></span>
          <span>${esc(activeAnn?.tag || 'ประกาศ')}</span>
        </div>
        <div class="announce-sep" aria-hidden="true"></div>
        <div class="announce-main" id="ann-open" title="คลิกเพื่ออ่านประกาศฉบับเต็ม">
          <span class="announce-title">${esc(activeAnn ? activeAnn.title : 'ยังไม่มีประกาศในขณะนี้')}</span>
          ${activeAnn ? `<span class="announce-date">${fmtDate(activeAnn.created_at)}</span>` : ''}
        </div>
        ${announcements.length > 1 ? `
          <div class="announce-nav">
            <button type="button" class="icon-btn" id="ann-prev" aria-label="ประกาศก่อนหน้า">${ic('chev-l', 'ic-sm')}</button>
            <span class="muted num sm" style="min-width:28px;text-align:center;">${state.annIndex + 1}/${announcements.length}</span>
            <button type="button" class="icon-btn" id="ann-next" aria-label="ประกาศถัดไป">${ic('chev-r', 'ic-sm')}</button>
          </div>
        ` : ''}
      </section>

      <!-- 4. FEATURED COURSES -->
      <section class="stack-sm" style="margin-top:6px;">
        <div class="sec-head">
          <div>
            <h2>รายวิชาที่เปิดสอน</h2>
            <p>เลือกรายวิชาเพื่อดูบทเรียน หรือกดเข้าสู่ลิงก์ห้องเรียนออนไลน์โดยตรง</p>
          </div>
          <a href="#courses" class="btn sm soft">ดูรายวิชาทั้งหมด ${ic('arrow', 'ic-sm')}</a>
        </div>
        <div class="grid-2">
          ${courses.slice(0, 4).map(renderCourseCard).join('')}
        </div>
      </section>

      <!-- 5. LATEST LESSONS -->
      <section class="stack-sm">
        <div class="sec-head">
          <div>
            <h2>เนื้อหาและเอกสารล่าสุด</h2>
            <p>สรุปบทเรียน ใบงาน และสื่อประกอบการเรียนที่อัปเดตล่าสุด</p>
          </div>
          <a href="#lessons" class="btn sm soft">ดูเนื้อหาทั้งหมด ${ic('arrow', 'ic-sm')}</a>
        </div>
        <div class="stack-sm">
          ${lessons.slice(0, 4).map(renderLessonRow).join('')}
        </div>
      </section>
    </div>
  `;

  // Wire Hero Carousel
  const stage = root.querySelector('#hero-stage');
  const setSlide = (next) => {
    if (!banners.length) return;
    state.slideIndex = (next + banners.length) % banners.length;
    stage.querySelectorAll('.hero-slide').forEach((el, i) => {
      el.classList.toggle('active', i === state.slideIndex);
      el.tabIndex = i === state.slideIndex ? 0 : -1;
    });
    stage.querySelectorAll('.hero-dot').forEach((el, i) => el.classList.toggle('active', i === state.slideIndex));
    const ctr = stage.querySelector('#hero-counter');
    if (ctr) ctr.textContent = `${state.slideIndex + 1} / ${banners.length}`;
    const bar = stage.querySelector('#hero-progress');
    if (bar) {
      bar.classList.remove('running');
      void bar.offsetWidth;
      bar.classList.add('running');
    }
  };

  if (banners.length > 1) {
    root.querySelector('#hero-prev')?.addEventListener('click', (e) => { e.stopPropagation(); setSlide(state.slideIndex - 1); });
    root.querySelector('#hero-next')?.addEventListener('click', (e) => { e.stopPropagation(); setSlide(state.slideIndex + 1); });
    root.querySelectorAll('[data-dot]').forEach((d) => d.addEventListener('click', (e) => { e.stopPropagation(); setSlide(Number(d.dataset.dot)); }));
    const startAuto = () => { stopSlideTimer(); slideTimer = setInterval(() => setSlide(state.slideIndex + 1), 6000); };
    startAuto();
    stage.addEventListener('mouseenter', stopSlideTimer);
    stage.addEventListener('mouseleave', startAuto);

    let touchX = 0;
    stage.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; stopSlideTimer(); }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 42) setSlide(state.slideIndex + (dx < 0 ? 1 : -1));
      startAuto();
    }, { passive: true });
  }

  root.querySelectorAll('.hero-slide').forEach((el) => {
    const go = () => navigateLink(el.dataset.link, el.dataset.newTab === '1');
    el.addEventListener('click', go);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  // Wire Announcement Bar
  root.querySelector('#ann-prev')?.addEventListener('click', () => { state.annIndex = (state.annIndex - 1 + announcements.length) % announcements.length; render(); });
  root.querySelector('#ann-next')?.addEventListener('click', () => { state.annIndex = (state.annIndex + 1) % announcements.length; render(); });
  root.querySelector('#ann-open')?.addEventListener('click', () => { if (activeAnn) openAnnouncementModal(activeAnn); });

  bindCourseLessonClicks(root);
}

/* ───────────────────────── COURSES & LESSONS ───────────────────────── */
function countLessonsForCourse(courseId) {
  return state.data.lessons.filter((l) => l.is_published !== false && String(l.course_id) === String(courseId)).length;
}

function getCourseById(courseId) {
  return state.data.courses.find((c) => String(c.id) === String(courseId));
}

function renderCourseCard(c) {
  const hasExt = Boolean(c.link_url);
  const cnt = countLessonsForCourse(c.id);
  return `
    <article class="course-card">
      <div class="course-cover ${c.image_url ? 'has-image' : `bg-${esc(c.theme || 'emerald')}`}"
           style="${c.image_url ? `background-image:url('${esc(c.image_url)}')` : ''}">
        <div class="row-between">
          <span class="course-chip">${esc(c.code || c.category || 'รายวิชา')}</span>
          ${c.level ? `<span class="course-chip">${esc(c.level)}</span>` : ''}
        </div>
        <div style="font-size:12px;font-weight:600;opacity:.92;">${esc(c.category || 'ทั่วไป')}</div>
      </div>
      <div class="course-body">
        <h3 class="course-title">${esc(c.title)}</h3>
        <p class="course-desc">${esc(c.description || 'คลิกเพื่อดูรายละเอียดและเนื้อหาของรายวิชานี้')}</p>
        <div class="course-foot">
          <span class="muted sm row" style="gap:5px;">${ic('book', 'ic-sm')} ${cnt} เนื้อหา</span>
          <button type="button" class="btn sm primary"
                  data-open-course="${esc(c.id)}"
                  data-course-url="${esc(c.link_url || '')}"
                  data-course-newtab="${c.open_new_tab ? '1' : '0'}">
            ${hasExt ? 'เข้าสู่ห้องเรียน' : 'ดูเนื้อหา'}
            ${ic(hasExt ? 'ext' : 'arrow', 'ic-sm')}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderLessonRow(l) {
  const c = getCourseById(l.course_id);
  return `
    <div class="st-row clickable" data-open-lesson="${esc(l.id)}" role="button" tabindex="0">
      <div class="kpi-icon c-pri" style="width:42px;height:42px;border-radius:13px;">${ic('book')}</div>
      <div class="flex1">
        <div class="row-wrap" style="gap:6px;margin-bottom:4px;">
          ${c ? `<span class="badge pri">${esc(c.code ? `${c.code} · ` : '')}${esc(c.title)}</span>` : ''}
          ${l.duration ? `<span class="badge">${ic('clock', 'ic-sm')} ${esc(l.duration)}</span>` : ''}
          <span class="muted sm">${fmtDate(l.created_at)}</span>
        </div>
        <h3 style="font-size:15.5px;margin-bottom:2px;">${esc(l.title)}</h3>
        <p class="muted sm">${esc(l.summary || 'คลิกเพื่อเปิดอ่านเนื้อหาทั้งหมด')}</p>
      </div>
      <span class="btn sm soft">อ่านเนื้อหา ${ic('arrow', 'ic-sm')}</span>
    </div>
  `;
}

function renderCourses(root) {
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
          <h1 style="font-size:26px;font-weight:800;">รายวิชาทั้งหมด</h1>
          <p class="muted" style="margin-top:3px;">เลือกดูรายวิชา บทเรียน หรือกดเข้าสู่ห้องเรียนออนไลน์</p>
        </div>
        <label class="input-icon" style="width:270px;max-width:100%;">
          ${ic('search')}
          <input id="course-search" type="search" value="${esc(state.courseSearch)}" placeholder="ค้นหารายวิชาหรือรหัสวิชา..." />
        </label>
      </div>

      <div class="chips">
        ${cats.map((cat) => `<button type="button" class="${state.courseFilter === cat ? 'on' : ''}" data-cat="${esc(cat)}">${esc(cat)}</button>`).join('')}
      </div>

      ${list.length ? `<div class="grid-2">${list.map(renderCourseCard).join('')}</div>` : `<div class="empty-box">ไม่พบรายวิชาที่ตรงกับคำค้นหา</div>`}
    </div>
  `;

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
  const courses = state.data.courses.filter((c) => c.is_active !== false);
  const all = state.data.lessons
    .filter((l) => l.is_published !== false)
    .sort((a, b) => (Number(b.created_at) || 0) - (Number(a.created_at) || 0));
  const q = state.lessonSearch.trim().toLowerCase();
  const list = all.filter((l) => {
    if (state.lessonCourseFilter && String(l.course_id) !== String(state.lessonCourseFilter)) return false;
    const c = getCourseById(l.course_id);
    if (q && !`${l.title} ${l.summary} ${l.content} ${c?.title || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  root.innerHTML = `
    <div class="stack">
      <div class="row-between">
        <div>
          <h1 style="font-size:26px;font-weight:800;">คลังเนื้อหาและบทเรียน</h1>
          <p class="muted" style="margin-top:3px;">คลิกที่แต่ละหัวข้อเพื่ออ่านสรุปบทเรียนและเปิดเอกสารประกอบ</p>
        </div>
        <div class="row-wrap">
          <select class="input" id="lesson-course" style="width:220px;">
            <option value="">ทุกรายวิชา</option>
            ${courses.map((c) => `<option value="${esc(c.id)}" ${String(state.lessonCourseFilter) === String(c.id) ? 'selected' : ''}>${esc(c.code ? `${c.code} · ` : '')}${esc(c.title)}</option>`).join('')}
          </select>
          <label class="input-icon" style="width:230px;">
            ${ic('search')}
            <input id="lesson-search" type="search" value="${esc(state.lessonSearch)}" placeholder="ค้นหาเนื้อหา..." />
          </label>
        </div>
      </div>

      ${list.length ? `<div class="stack-sm">${list.map(renderLessonRow).join('')}</div>` : `<div class="empty-box">ยังไม่มีเนื้อหาในหมวดหมู่นี้</div>`}
    </div>
  `;

  root.querySelector('#lesson-course').addEventListener('change', (e) => { state.lessonCourseFilter = e.target.value; renderLessons(root); });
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
  root.querySelectorAll('[data-open-course]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.courseUrl) {
        navigateLink(btn.dataset.courseUrl, btn.dataset.courseNewtab === '1');
      } else {
        state.lessonCourseFilter = btn.dataset.openCourse;
        window.location.hash = `#lessons?course=${encodeURIComponent(btn.dataset.openCourse)}`;
      }
    });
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

function openLessonModal(l) {
  const c = getCourseById(l.course_id);
  openModal(l.title, `
    <div class="stack-sm">
      <div class="row-wrap" style="gap:8px;">
        ${c ? `<span class="badge pri">${esc(c.code ? `${c.code} · ` : '')}${esc(c.title)}</span>` : ''}
        ${l.duration ? `<span class="badge">${ic('clock', 'ic-sm')} ${esc(l.duration)}</span>` : ''}
        <span class="muted sm">อัปเดต ${fmtDate(l.created_at)}</span>
      </div>
      ${l.summary ? `<p style="font-weight:600;color:var(--ink);">${esc(l.summary)}</p>` : ''}
      <div class="lesson-prose">${esc(l.content || 'ยังไม่มีรายละเอียดเพิ่มเติม')}</div>
      ${l.resource_url ? `
        <div class="row-between" style="padding-top:6px;">
          <span class="muted sm">เอกสาร / ลิงก์ประกอบการเรียน</span>
          <a href="${esc(sanitizeUrl(l.resource_url))}" target="_blank" rel="noopener noreferrer" class="btn primary">
            ${esc(l.resource_label || 'เปิดเอกสาร / ลิงก์เพิ่มเติม')} ${ic('ext', 'ic-sm')}
          </a>
        </div>
      ` : ''}
    </div>
  `, { large: true });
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
        <h1 style="font-size:26px;font-weight:800;">ช่องทางการติดต่อคุณครู</h1>
        <p class="muted" style="margin-top:3px;">สอบถามเรื่องบทเรียน การส่งงาน หรือส่งข้อความถึงคุณครูได้โดยตรง</p>
      </div>

      <div class="contact-grid">
        <div class="stack-sm">
          <div class="card card-pad stack-sm">
            <div class="row">
              <span class="brand-mark" style="width:54px;height:54px;border-radius:16px;">
                ${s.logo_url ? `<img src="${esc(s.logo_url)}" alt="teacher" />` : ic('grad', 'ic-lg')}
              </span>
              <div>
                <h2 style="font-size:18.5px;">${esc(s.teacher_name)}</h2>
                <p class="muted sm">${esc(s.teacher_role)}</p>
              </div>
            </div>
            <p style="color:var(--ink-2);font-size:14px;">${esc(s.teacher_bio)}</p>
          </div>

          <div class="stack-sm">
            ${s.contact_line ? `
              <a class="contact-channel" href="${esc(sanitizeUrl(s.contact_line_url, '#contact'))}" ${s.contact_line_url ? 'target="_blank" rel="noopener noreferrer"' : ''}>
                <div class="kpi-icon c-pri" style="width:42px;height:42px;border-radius:13px;">${ic('msg')}</div>
                <div class="flex1"><div class="muted sm">LINE ID / Official</div><b>${esc(s.contact_line)}</b></div>
                ${ic('ext', 'ic-sm')}
              </a>
            ` : ''}
            ${s.contact_facebook ? `
              <a class="contact-channel" href="${esc(sanitizeUrl(s.contact_facebook_url, '#contact'))}" ${s.contact_facebook_url ? 'target="_blank" rel="noopener noreferrer"' : ''}>
                <div class="kpi-icon c-sky" style="width:42px;height:42px;border-radius:13px;">${ic('users')}</div>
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

/* ───────────────────────── AUTH MODAL (Nurse Room Clean Auth Card) ───────────────────────── */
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
      if (found.role === 'admin') window.location.hash = '#admin';
      else render();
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

/* ───────────────────────── QR SHARE MODAL (With Auto ?api= Link!) ───────────────────────── */
function openQrModal() {
  const shareUrlObj = new URL(window.location.href.split('#')[0]);
  if (state.gasUrl) shareUrlObj.searchParams.set('api', state.gasUrl);
  const shareUrl = shareUrlObj.toString();

  let svgQr = '';
  try {
    const q = qrcode(0, 'M');
    q.addData(shareUrl);
    q.make();
    svgQr = q.createSvgTag({ scalable: true, margin: 2 });
  } catch { svgQr = '<p class="muted">ไม่สามารถสร้าง QR ได้</p>'; }

  openModal('QR Code แชร์ลิงก์เว็บไซต์', `
    <div class="stack-sm" style="text-align:center;">
      <p class="muted sm">${state.gasUrl ? 'สแกน QR นี้แล้วเว็บจะเชื่อมกับ Google Sheets ของคุณครูให้อัตโนมัติทันที' : 'แชร์ QR Code หรือลิงก์นี้ให้นักเรียนเข้าสู่หน้าเว็บได้เลย'}</p>
      <div class="qr-box"><div style="width:210px;height:210px;">${svgQr}</div></div>
      <div class="row" style="gap:8px;">
        <input class="input" id="qr-url-inp" readonly value="${esc(shareUrl)}" />
        <button type="button" class="btn primary" id="btn-copy-qr">${ic('copy', 'ic-sm')} คัดลอก</button>
      </div>
    </div>
  `, {
    onMount: (m) => {
      m.querySelector('#btn-copy-qr').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(shareUrl); toast('คัดลอกลิงก์เว็บเรียบร้อยแล้ว'); }
        catch { m.querySelector('#qr-url-inp').select(); document.execCommand('copy'); toast('คัดลอกลิงก์แล้ว'); }
      });
    },
  });
}

/* ───────────────────────── ADMIN PANEL (Nurse Room Exact Polish) ───────────────────────── */
function renderAdmin(root) {
  const d = state.data;
  const unread = d.messages.filter((m) => !m.is_read).length;

  const tabs = [
    { id: 'banners', label: `แบนเนอร์ (${d.banners.length})`, icon: 'image' },
    { id: 'courses', label: `รายวิชา (${d.courses.length})`, icon: 'list' },
    { id: 'lessons', label: `เนื้อหา (${d.lessons.length})`, icon: 'book' },
    { id: 'announcements', label: `ประกาศ (${d.announcements.length})`, icon: 'megaphone' },
    { id: 'settings', label: 'ตั้งค่า & Google Sheets', icon: 'sheet' },
    { id: 'messages', label: `ข้อความ${unread ? ` (${unread})` : ''}`, icon: 'msg' },
    { id: 'users', label: `ผู้ใช้ (${d.users.length})`, icon: 'users' },
  ];

  root.innerHTML = `
    <div class="stack">
      <div class="row-between">
        <div>
          <h1 style="font-size:24px;font-weight:800;display:flex;align-items:center;gap:9px;">
            <span style="color:var(--pri);display:inline-flex;">${ic('shield', 'ic-lg')}</span> ระบบหลังบ้านคุณครู
          </h1>
          <p class="muted" style="margin-top:3px;">จัดการแบนเนอร์กดไปต่อ รายวิชา เนื้อหา ประกาศ และเชื่อมต่อ Google Sheets แบบ 2 ทาง</p>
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
  else if (state.adminTab === 'announcements') renderAdminAnnouncements(body);
  else if (state.adminTab === 'settings') renderAdminSettings(body);
  else if (state.adminTab === 'messages') renderAdminMessages(body);
  else if (state.adminTab === 'users') renderAdminUsers(body);
}

/* 1. Admin Banners */
function renderAdminBanners(el) {
  const list = [...state.data.banners].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  el.innerHTML = `
    <div class="stack-sm">
      <div class="row-between">
        <div>
          <h3>สไลด์แบนเนอร์กดไปต่อ</h3>
          <p class="muted sm">อัปโหลดรูปแบนเนอร์และใส่ลิงก์ปลายทาง (เช่น <code>#courses</code>, <code>#lessons</code> หรือลิงก์เว็บห้องเรียน <code>https://...</code>)</p>
        </div>
        <button type="button" class="btn primary" id="btn-add-banner">${ic('plus', 'ic-sm')} เพิ่มแบนเนอร์ใหม่</button>
      </div>
      ${list.length ? list.map((b, i) => `
        <div class="st-row">
          <div class="admin-thumb ${b.image_url ? '' : `bg-${esc(b.theme || 'emerald')}`}" style="${b.image_url ? `background-image:url('${esc(b.image_url)}')` : ''}">
            ${b.image_url ? '' : `สไลด์ ${i + 1}`}
          </div>
          <div class="flex1">
            <div class="row-wrap" style="gap:6px;margin-bottom:4px;">
              <b>${esc(b.title)}</b>
              ${b.is_active !== false ? `<span class="badge ok">แสดงผล</span>` : `<span class="badge">ซ่อนอยู่</span>`}
              ${b.badge ? `<span class="badge pri">${esc(b.badge)}</span>` : ''}
            </div>
            <div class="muted sm">ลิงก์: <code>${esc(b.link_url || '#courses')}</code> ${b.open_new_tab ? '· แท็บใหม่' : ''} · ลำดับ ${b.sort_order}</div>
          </div>
          <div class="row">
            <button type="button" class="btn sm" data-edit-bn="${esc(b.id)}">${ic('edit', 'ic-sm')} แก้ไข</button>
            <button type="button" class="btn sm danger" data-del-bn="${esc(b.id)}">${ic('trash', 'ic-sm')}</button>
          </div>
        </div>
      `).join('') : `<div class="empty-box">ยังไม่มีแบนเนอร์</div>`}
    </div>
  `;

  el.querySelector('#btn-add-banner').addEventListener('click', () => openBannerModal(null));
  el.querySelectorAll('[data-edit-bn]').forEach((b) => b.addEventListener('click', () => openBannerModal(state.data.banners.find((x) => x.id === b.dataset.editBn))));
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
  openModal(isEdit ? 'แก้ไขแบนเนอร์' : 'เพิ่มแบนเนอร์ใหม่', `
    <form id="bn-form" class="stack-sm">
      <div class="field">
        <label class="field-label">หัวข้อแบนเนอร์ *</label>
        <input class="input" name="title" required value="${esc(item?.title || '')}" placeholder="เช่น เข้าสู่ห้องเรียนออนไลน์ วิชาดนตรี 2" />
      </div>
      <div class="field">
        <label class="field-label">คำอธิบายสั้น ๆ</label>
        <textarea class="input" name="subtitle" style="min-height:76px;">${esc(item?.subtitle || '')}</textarea>
      </div>
      <div class="grid-2">
        <div class="field">
          <label class="field-label">ป้ายกำกับด้านบน</label>
          <input class="input" name="badge" value="${esc(item?.badge || 'แนะนำ')}" />
        </div>
        <div class="field">
          <label class="field-label">ข้อความบนปุ่มกดไปต่อ</label>
          <input class="input" name="cta_label" value="${esc(item?.cta_label || 'กดเพื่อไปต่อ')}" />
        </div>
      </div>
      <div class="grid-2">
        <div class="field">
          <label class="field-label">ลิงก์ปลายทางเมื่อคลิก *</label>
          <input class="input" name="link_url" value="${esc(item?.link_url || '#courses')}" placeholder="#courses หรือ https://..." />
          <small>ใส่ #courses, #lessons, #contact หรือลิงก์เว็บอื่น https://...</small>
        </div>
        <div class="field">
          <label class="field-label">ลำดับสไลด์</label>
          <input class="input" type="number" name="sort_order" value="${esc(item?.sort_order ?? state.data.banners.length + 1)}" />
        </div>
      </div>
      <div class="field">
        <label class="field-label">รูปภาพแบนเนอร์ (อัปโหลดหรือวางลิงก์รูป — ไม่ใส่จะใช้ภาพกราฟิกธีม)</label>
        <div class="upload-box">
          <img id="bn-prev" class="upload-preview ${item?.image_url ? '' : 'hidden'}" src="${esc(item?.image_url || '')}" alt="preview" />
          <div class="flex1 stack-sm" style="gap:8px;">
            <input class="input" name="image_url" id="bn-img-url" value="${esc(item?.image_url || '')}" placeholder="วาง URL รูป https://... หรืออัปโหลดจากเครื่อง" />
            <div class="row-wrap">
              <label class="btn sm soft" style="cursor:pointer;">
                ${ic('upload', 'ic-sm')} อัปโหลดรูปจากเครื่อง
                <input type="file" id="bn-file" accept="image/*" hidden />
              </label>
              <button type="button" class="btn sm ghost" id="bn-clear-img">ใช้ภาพกราฟิกธีม</button>
            </div>
          </div>
        </div>
      </div>
      <div class="field">
        <label class="field-label">ธีมสีพื้นหลัง (เมื่อไม่ใส่รูป)</label>
        <select class="input" name="theme">
          ${BG_THEMES.map((t) => `<option value="${t.id}" ${(item?.theme || 'emerald') === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
        </select>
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
      m.querySelector('#bn-file').addEventListener('change', async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          const dataUrl = await compressImageFile(f, 1100, 42000);
          inp.value = dataUrl;
          prev.src = dataUrl;
          prev.classList.remove('hidden');
          toast('บีบอัดและแนบรูปแบนเนอร์พร้อมซิงก์แล้ว');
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
          sort_order: Number(fd.get('sort_order') || 1),
          image_url: sanitizeUrl(fd.get('image_url'), ''),
          theme: String(fd.get('theme') || 'emerald'),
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

/* 2. Admin Courses */
function renderAdminCourses(el) {
  const list = [...state.data.courses].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
  el.innerHTML = `
    <div class="stack-sm">
      <div class="row-between">
        <div><h3>จัดการรายวิชา</h3><p class="muted sm">เพิ่มรายวิชาหรือใส่ลิงก์เว็บห้องเรียนภายนอกเพื่อให้กดไปต่อได้โดยตรง</p></div>
        <button type="button" class="btn primary" id="btn-add-cs">${ic('plus', 'ic-sm')} เพิ่มรายวิชา</button>
      </div>
      ${list.map((c) => `
        <div class="st-row">
          <div class="admin-thumb bg-${esc(c.theme || 'emerald')}">${esc(c.code || 'วิชา')}</div>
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
      <div class="grid-2">
        <div class="field"><label class="field-label">หมวดหมู่</label><input class="input" name="category" value="${esc(item?.category || 'วิชาพื้นฐาน')}" /></div>
        <div class="field"><label class="field-label">ธีมสีปก</label><select class="input" name="theme">${BG_THEMES.map((t) => `<option value="${t.id}" ${(item?.theme || 'emerald') === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}</select></div>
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
    onMount: (m) => {
      m.querySelector('#cs-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rec = {
          id: item?.id || uid('cs'),
          code: String(fd.get('code') || '').trim(),
          title: String(fd.get('title') || '').trim(),
          level: String(fd.get('level') || '').trim(),
          category: String(fd.get('category') || 'ทั่วไป').trim(),
          theme: String(fd.get('theme') || 'emerald'),
          description: String(fd.get('description') || '').trim(),
          link_url: sanitizeUrl(fd.get('link_url'), ''),
          image_url: item?.image_url || '',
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

/* 3. Admin Lessons */
function renderAdminLessons(el) {
  const list = [...state.data.lessons].sort((a, b) => (Number(b.created_at) || 0) - (Number(a.created_at) || 0));
  el.innerHTML = `
    <div class="stack-sm">
      <div class="row-between">
        <div><h3>จัดการเนื้อหา / บทเรียน</h3><p class="muted sm">เพิ่มบทเรียน สรุปความรู้ และแนบลิงก์เอกสารประกอบ</p></div>
        <button type="button" class="btn primary" id="btn-add-ls">${ic('plus', 'ic-sm')} เพิ่มเนื้อหา</button>
      </div>
      ${list.map((l) => {
        const c = getCourseById(l.course_id);
        return `
          <div class="st-row">
            <div class="flex1">
              <div class="row-wrap" style="gap:6px;margin-bottom:4px;">
                <b>${esc(l.title)}</b>
                ${c ? `<span class="badge pri">${esc(c.title)}</span>` : ''}
                ${l.is_published !== false ? `<span class="badge ok">เผยแพร่</span>` : `<span class="badge">ซ่อน</span>`}
              </div>
              <div class="muted sm">${esc(l.summary || '')}</div>
            </div>
            <div class="row">
              <button type="button" class="btn sm" data-edit-ls="${esc(l.id)}">${ic('edit', 'ic-sm')} แก้ไข</button>
              <button type="button" class="btn sm danger" data-del-ls="${esc(l.id)}">${ic('trash', 'ic-sm')}</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
  el.querySelector('#btn-add-ls').addEventListener('click', () => openLessonFormModal(null));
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
  openModal(isEdit ? 'แก้ไขเนื้อหา' : 'เพิ่มเนื้อหาใหม่', `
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
      <div class="field"><label class="field-label">ชื่อหัวข้อเนื้อหา *</label><input class="input" name="title" required value="${esc(item?.title || '')}" /></div>
      <div class="field"><label class="field-label">คำอธิบายย่อ</label><input class="input" name="summary" value="${esc(item?.summary || '')}" /></div>
      <div class="field"><label class="field-label">รายละเอียดเนื้อหา</label><textarea class="input" name="content" style="min-height:130px;">${esc(item?.content || '')}</textarea></div>
      <div class="grid-2">
        <div class="field"><label class="field-label">ลิงก์เอกสาร / YouTube / Drive</label><input class="input" name="resource_url" value="${esc(item?.resource_url || '')}" placeholder="https://..." /></div>
        <div class="field"><label class="field-label">ข้อความปุ่มเปิดลิงก์</label><input class="input" name="resource_label" value="${esc(item?.resource_label || 'เปิดเอกสาร / ลิงก์เพิ่มเติม')}" /></div>
      </div>
      <label class="switch"><input type="checkbox" name="is_published" ${item ? (item.is_published !== false ? 'checked' : '') : 'checked'} /><span class="switch-ui"></span>เผยแพร่บนหน้าเว็บ</label>
      <div class="row" style="justify-content:flex-end;margin-top:8px;">
        <button type="button" class="btn" data-close-modal>ยกเลิก</button>
        <button type="submit" class="btn primary">${isEdit ? 'บันทึก' : 'เพิ่มเนื้อหา'}</button>
      </div>
    </form>
  `, {
    large: true,
    onMount: (m) => {
      m.querySelector('#ls-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const rec = {
          id: item?.id || uid('ls'),
          course_id: String(fd.get('course_id') || ''),
          title: String(fd.get('title') || '').trim(),
          summary: String(fd.get('summary') || '').trim(),
          content: String(fd.get('content') || '').trim(),
          resource_url: sanitizeUrl(fd.get('resource_url'), ''),
          resource_label: String(fd.get('resource_label') || 'เปิดเอกสาร / ลิงก์เพิ่มเติม').trim(),
          duration: String(fd.get('duration') || '').trim(),
          is_published: fd.get('is_published') === 'on',
          created_at: item?.created_at || Date.now(),
        };
        if (isEdit) state.data.lessons = state.data.lessons.map((x) => (x.id === rec.id ? rec : x));
        else state.data.lessons.unshift(rec);
        saveLocal();
        closeModal();
        toast(isEdit ? 'บันทึกเนื้อหาแล้ว' : 'เพิ่มเนื้อหาแล้ว');
        render();
        await gasPost('upsertLesson', rec);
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

/* 5. Admin Settings & Google Apps Script (Exact Nurse Room Workflow!) */
function renderAdminSettings(el) {
  const s = state.data.settings;
  const stats = getStats();
  el.innerHTML = `
    <div class="stack">
      <!-- Google Sheets + Apps Script Connector Card -->
      <div class="card card-pad stack-sm" style="border-color:color-mix(in srgb, var(--pri) 28%, var(--line));">
        <div class="row-between">
          <div>
            <h3 style="display:flex;align-items:center;gap:8px;">${ic('sheet')} เชื่อมต่อ Google Sheets (Apps Script)</h3>
            <p class="muted sm">ซิงก์แบนเนอร์ รายวิชา เนื้อหา ประกาศ และผู้ใช้แบบเรียลไทม์ทุกเครื่องผ่าน Google Sheets ฟรี 100%</p>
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
          <button type="button" class="btn sm soft" id="btn-copy-gas">${ic('copy', 'ic-sm')} คัดลอกโค้ด Apps Script (Code.gs)</button>
          <button type="button" class="btn sm" id="btn-sync-gas" ${state.gasUrl ? '' : 'disabled'}>${ic('refresh', 'ic-sm')} ซิงก์ข้อมูลทันที</button>
          <button type="button" class="btn sm" id="btn-qr-adm">${ic('qr', 'ic-sm')} QR ลิงก์เว็บพร้อมเชื่อมต่อ</button>
        </div>

        <div style="background:var(--surface-2);border:1px solid var(--line);border-radius:14px;padding:13px 15px;font-size:13px;color:var(--ink-2);line-height:1.65;">
          <b>วิธีติดตั้ง Google Apps Script (ทำครั้งเดียว 2 นาที):</b><br/>
          1. กดปุ่ม <b>คัดลอกโค้ด Apps Script</b> ด้านบน<br/>
          2. เปิด Google Sheet ใหม่ → เมนู <b>ส่วนขยาย (Extensions) → Apps Script</b> → ลบโค้ดเดิมแล้ววางลงไป กดบันทึก<br/>
          3. กด <b>ทำให้ใช้งานได้ (Deploy) → รายการใหม่ (New deployment) → เว็บแอป (Web app)</b><br/>
          4. ตั้งค่า Execute as: <b>ฉัน (Me)</b> และ Who has access: <b>ทุกคน (Anyone)</b> → กด Deploy แล้วคัดลอก URL (<code>/exec</code>) มาวางด้านบนครับ
        </div>
      </div>

      <!-- Site & Theme & Contact Settings -->
      <form id="set-form" class="card card-pad stack-sm">
        <h3>โทนสีและข้อมูลหน้าเว็บไซต์</h3>
        <div class="field">
          <label class="field-label">ธีมสีเว็บไซต์</label>
          <div class="palette-picker">
            ${PALETTES.map((p) => `
              <button type="button" class="pal-opt ${(s.palette || 'emerald') === p.id ? 'active' : ''}" data-pick-pal="${p.id}">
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

      <!-- Backup & Password -->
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
  el.querySelector('#btn-qr-adm')?.addEventListener('click', openQrModal);
  el.querySelector('#btn-copy-gas').addEventListener('click', async () => {
    try {
      const code = await (await fetch('./apps-script/Code.gs')).text();
      await navigator.clipboard.writeText(code);
      toast('คัดลอกโค้ด Apps Script (Code.gs) เรียบร้อยแล้ว!');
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

async function init() {
  // Check ?api= in URL so shared links & QR codes auto-connect to teacher's Apps Script
  const params = new URLSearchParams(window.location.search);
  const apiParam = (params.get('api') || '').trim();
  if (apiParam && /^https:\/\/script\.google\.com\//i.test(apiParam)) {
    localStorage.setItem(GAS_URL_KEY, apiParam);
  }
  state.gasUrl = (localStorage.getItem(GAS_URL_KEY) || '').trim();

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && saved.settings && Array.isArray(saved.banners)) {
      state.data = saved;
    } else {
      state.data = await createDefaultData();
      saveLocal();
    }
  } catch {
    state.data = await createDefaultData();
    saveLocal();
  }

  loadSession();
  applyPalette();
  parseHash();
  render();

  if (state.gasUrl) {
    syncFromGas(true);
  }
}

init();
