/**
 * เว็บไซต์พอร์ทัลคุณครู (Teacher Portal) — ตัวเชื่อม Google Sheets (Apps Script v5)
 * รองรับซิงก์ข้อมูล 2 ทางแบบเรียลไทม์ระหว่างหน้าเว็บ GitHub Pages และ Google Sheets:
 * - แบนเนอร์กดไปต่อ (รูปภาพ/GIF, โหมดรูปเต็มใบ image_only, ลิงก์ปลายทาง, ลำดับ)
 * - รายวิชา (รูปปก, ลิงก์ห้องเรียนภายนอก, หมวดหมู่)
 * - เนื้อหาบทเรียน (สไลด์, คลิปวิดีโอ YouTube, ใบงาน PDF, แบบทดสอบ, ปักหมุด, เวลาอัปเดตสำหรับป้าย NEW)
 * - เช็คชื่อเข้าเรียน (สแกนหน้า 106 จุด + ArcFace 13 ห้อง), ใบหน้านักเรียนเพิ่มเติม, และรายชื่อนักเรียนเพิ่มเติม/แก้ไข/ลบ
 * - กำหนดการ / วันสอบ / กำหนดส่งงาน (นับถอยหลังอัตโนมัติ)
 * - แถบประกาศ, สมัครสมาชิก/บัญชีผู้ใช้, กล่องข้อความติดต่อคุณครู, และการตั้งค่าเว็บไซต์
 */

var TZ = 'Asia/Bangkok';
var SHEETS = {
  BANNERS: 'แบนเนอร์',
  COURSES: 'รายวิชา',
  LESSONS: 'เนื้อหา',
  SCHEDULES: 'กำหนดการ',
  ANNOUNCEMENTS: 'ประกาศ',
  USERS: 'ผู้ใช้งาน',
  MESSAGES: 'ข้อความติดต่อ',
  ATTENDANCE: 'เช็คชื่อเข้าเรียน',
  FACE_OVERRIDES: 'ใบหน้านักเรียนเพิ่มเติม',
  STUDENT_OVERRIDES: 'รายชื่อนักเรียนเพิ่มเติม',
  SETTINGS: 'ตั้งค่าระบบ'
};

function getSheet_(name, headers, bg) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground(bg || '#3b738f')
      .setFontColor('#ffffff');
    sh.setFrozenRows(1);
  } else if (sh.getLastColumn() < headers.length) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground(bg || '#3b738f')
      .setFontColor('#ffffff');
  }
  return sh;
}

function getBannersSheet_() {
  return getSheet_(SHEETS.BANNERS, [
    'id', 'title', 'subtitle', 'badge', 'cta_label', 'link_url',
    'open_new_tab', 'image_url', 'theme', 'sort_order', 'is_active', 'image_only', 'updated_at'
  ], '#3b738f');
}

function getCoursesSheet_() {
  return getSheet_(SHEETS.COURSES, [
    'id', 'code', 'title', 'level', 'category', 'description',
    'link_url', 'open_new_tab', 'image_url', 'theme', 'sort_order', 'is_active', 'updated_at'
  ], '#478978');
}

function getLessonsSheet_() {
  return getSheet_(SHEETS.LESSONS, [
    'id', 'course_id', 'title', 'summary', 'content', 'resource_url',
    'resource_label', 'duration', 'is_published', 'created_at', 'image_url', 'slide_url', 'is_pinned',
    'video_url', 'worksheet_url', 'quiz_url', 'updated_at'
  ], '#355c7d');
}

function getSchedulesSheet_() {
  return getSheet_(SHEETS.SCHEDULES, [
    'id', 'title', 'course_id', 'due_date', 'category', 'note', 'link_url', 'is_active', 'created_at'
  ], '#4c7b8b');
}

function getAnnouncementsSheet_() {
  return getSheet_(SHEETS.ANNOUNCEMENTS, [
    'id', 'title', 'body', 'tag', 'link_url', 'is_pinned', 'is_active', 'created_at'
  ], '#b07d4f');
}

function getUsersSheet_() {
  return getSheet_(SHEETS.USERS, [
    'id', 'username', 'pass_hash', 'role', 'display_name', 'classroom', 'email', 'created_at'
  ], '#475569');
}

function getMessagesSheet_() {
  return getSheet_(SHEETS.MESSAGES, [
    'id', 'sender_name', 'sender_contact', 'subject', 'body', 'is_read', 'created_at'
  ], '#526d82');
}

function getAttendanceSheet_() {
  var sh = getSheet_(SHEETS.ATTENDANCE, [
    'id', 'date', 'time', 'course_id', 'course_title', 'room',
    'student_code', 'student_no', 'student_name', 'status',
    'method', 'confidence', 'note', 'recorded_by', 'updated_at'
  ], '#0f766e');
  sh.getRange('B:C').setNumberFormat('@');
  sh.getRange('G:G').setNumberFormat('@');
  return sh;
}

function getFaceOverridesSheet_() {
  var sh = getSheet_(SHEETS.FACE_OVERRIDES, [
    'code', 'bundle_json', 'geo_json', 'photo', 'updated_at'
  ], '#1e3a5f');
  sh.getRange('A:A').setNumberFormat('@');
  return sh;
}

function getStudentOverridesSheet_() {
  var sh = getSheet_(SHEETS.STUDENT_OVERRIDES, [
    'code', 'no', 'name', 'room', 'deleted', 'custom', 'photo', 'updated_at'
  ], '#2c5b74');
  sh.getRange('A:A').setNumberFormat('@');
  sh.getRange('D:D').setNumberFormat('@');
  return sh;
}

function getSettingsSheet_() {
  return getSheet_(SHEETS.SETTINGS, ['key', 'value', 'updated_at'], '#334155');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function nowStr_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
}

function asBool_(v, defVal) {
  if (v === '' || v === null || v === undefined) return defVal;
  if (v === true || v === 1 || String(v) === 'true' || String(v) === '1') return true;
  if (v === false || v === 0 || String(v) === 'false' || String(v) === '0') return false;
  return defVal;
}

function readTable_(sh) {
  var lastRow = sh.getLastRow();
  var lastCol = sh.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  var headers = sh.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  var rows = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();
  var out = [];
  for (var i = 0; i < rows.length; i++) {
    var id = rows[i][0];
    if (id === '' || id === null || id === undefined) continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      obj[headers[c]] = rows[i][c];
    }
    out.push(obj);
  }
  return out;
}

function readSettings_() {
  var sh = getSettingsSheet_();
  var last = sh.getLastRow();
  var map = {};
  if (last < 2) return map;
  var vals = sh.getRange(2, 1, last - 1, 2).getValues();
  for (var i = 0; i < vals.length; i++) {
    var k = String(vals[i][0] || '').trim();
    if (k) map[k] = String(vals[i][1] === null || vals[i][1] === undefined ? '' : vals[i][1]);
  }
  return map;
}

function findRowById_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var vals = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
  for (var i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][0]) === String(id)) return i + 2;
  }
  return -1;
}

function upsertRow_(sh, id, values) {
  var row = findRowById_(sh, id);
  if (row > 0) {
    sh.getRange(row, 1, 1, values.length).setValues([values]);
    return 'updated';
  }
  sh.appendRow(values);
  return 'added';
}

function deleteById_(sh, id) {
  var row = findRowById_(sh, id);
  if (row < 0) return 'not_found';
  sh.deleteRow(row);
  return 'deleted';
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var action = p.action || 'ping';

  if (action === 'sync') {
    var banners = readTable_(getBannersSheet_()).map(function (b) {
      return {
        id: String(b.id),
        title: String(b.title || ''),
        subtitle: String(b.subtitle || ''),
        badge: String(b.badge || ''),
        cta_label: String(b.cta_label || 'กดเพื่อไปต่อ'),
        link_url: String(b.link_url || '#courses'),
        open_new_tab: asBool_(b.open_new_tab, false),
        image_url: String(b.image_url || ''),
        theme: String(b.theme || 'mist'),
        sort_order: Number(b.sort_order || 1),
        is_active: asBool_(b.is_active, true),
        image_only: asBool_(b.image_only, false)
      };
    });
    var courses = readTable_(getCoursesSheet_()).map(function (c) {
      return {
        id: String(c.id),
        code: String(c.code || ''),
        title: String(c.title || ''),
        level: String(c.level || ''),
        category: String(c.category || 'วิชาพื้นฐาน'),
        description: String(c.description || ''),
        link_url: String(c.link_url || ''),
        open_new_tab: asBool_(c.open_new_tab, false),
        image_url: String(c.image_url || ''),
        theme: String(c.theme || 'mist'),
        sort_order: Number(c.sort_order || 1),
        is_active: asBool_(c.is_active, true)
      };
    });
    var lessons = readTable_(getLessonsSheet_()).map(function (l) {
      return {
        id: String(l.id),
        course_id: String(l.course_id || ''),
        title: String(l.title || ''),
        summary: String(l.summary || ''),
        content: String(l.content || ''),
        resource_url: String(l.resource_url || ''),
        resource_label: String(l.resource_label || 'เปิดเอกสาร / ลิงก์เพิ่มเติม'),
        duration: String(l.duration || ''),
        is_published: asBool_(l.is_published, true),
        created_at: Number(l.created_at || Date.now()),
        image_url: String(l.image_url || ''),
        slide_url: String(l.slide_url || ''),
        is_pinned: asBool_(l.is_pinned, false),
        video_url: String(l.video_url || ''),
        worksheet_url: String(l.worksheet_url || ''),
        quiz_url: String(l.quiz_url || ''),
        updated_at: Number(l.updated_at || 0)
      };
    });
    var schedules = readTable_(getSchedulesSheet_()).map(function (sc) {
      return {
        id: String(sc.id),
        title: String(sc.title || ''),
        course_id: String(sc.course_id || ''),
        due_date: String(sc.due_date || ''),
        category: String(sc.category || 'ส่งงาน'),
        note: String(sc.note || ''),
        link_url: String(sc.link_url || ''),
        is_active: asBool_(sc.is_active, true),
        created_at: Number(sc.created_at || Date.now())
      };
    });
    var announcements = readTable_(getAnnouncementsSheet_()).map(function (a) {
      return {
        id: String(a.id),
        title: String(a.title || ''),
        body: String(a.body || ''),
        tag: String(a.tag || 'ประกาศ'),
        link_url: String(a.link_url || ''),
        is_pinned: asBool_(a.is_pinned, false),
        is_active: asBool_(a.is_active, true),
        created_at: Number(a.created_at || Date.now())
      };
    });
    var users = readTable_(getUsersSheet_()).map(function (u) {
      return {
        id: String(u.id),
        username: String(u.username || ''),
        pass_hash: String(u.pass_hash || ''),
        role: String(u.role || 'student'),
        display_name: String(u.display_name || ''),
        classroom: String(u.classroom || ''),
        email: String(u.email || ''),
        created_at: Number(u.created_at || Date.now())
      };
    });
    var messages = readTable_(getMessagesSheet_()).map(function (m) {
      return {
        id: String(m.id),
        sender_name: String(m.sender_name || ''),
        sender_contact: String(m.sender_contact || ''),
        subject: String(m.subject || ''),
        body: String(m.body || ''),
        is_read: asBool_(m.is_read, false),
        created_at: Number(m.created_at || Date.now())
      };
    });
    var attendance = readTable_(getAttendanceSheet_()).map(function (r) {
      return {
        id: String(r.id),
        date: String(r.date || ''),
        time: String(r.time || ''),
        course_id: String(r.course_id || ''),
        course_title: String(r.course_title || ''),
        room: String(r.room || ''),
        student_code: String(r.student_code || ''),
        student_no: r.student_no === '' || r.student_no === null || r.student_no === undefined ? '' : Number(r.student_no),
        student_name: String(r.student_name || ''),
        status: String(r.status || 'present'),
        method: String(r.method || 'face'),
        confidence: Number(r.confidence || 0),
        note: String(r.note || ''),
        recorded_by: String(r.recorded_by || ''),
        updated_at: Number(r.updated_at || 0)
      };
    });
    var faceOverrides = readTable_(getFaceOverridesSheet_()).map(function (f) {
      var bundle = { d: [], w: [], u: [] };
      var geo = null;
      try {
        var parsed = JSON.parse(String(f.bundle_json || '{}'));
        if (parsed && typeof parsed === 'object') {
          bundle.d = Array.isArray(parsed.d) ? parsed.d : [];
          bundle.w = Array.isArray(parsed.w) ? parsed.w : [];
          bundle.u = Array.isArray(parsed.u) ? parsed.u : [];
        }
      } catch (e1) {}
      try {
        if (f.geo_json) geo = JSON.parse(String(f.geo_json));
      } catch (e2) {}
      return {
        code: String(f.code || ''),
        d: bundle.d,
        w: bundle.w,
        u: bundle.u,
        g: geo,
        photo: String(f.photo || ''),
        updated_at: Number(f.updated_at || 0)
      };
    });
    var studentOverrides = readTable_(getStudentOverridesSheet_()).map(function (st) {
      return {
        code: String(st.code || ''),
        no: st.no === '' || st.no === null || st.no === undefined ? null : Number(st.no),
        name: String(st.name || ''),
        room: String(st.room || ''),
        deleted: asBool_(st.deleted, false),
        custom: asBool_(st.custom, false),
        photo: String(st.photo || ''),
        updated_at: Number(st.updated_at || 0)
      };
    });

    return json_({
      ok: true,
      version: 5,
      ts: Date.now(),
      sheet: SpreadsheetApp.getActiveSpreadsheet().getName(),
      banners: banners,
      courses: courses,
      lessons: lessons,
      schedules: schedules,
      announcements: announcements,
      users: users,
      messages: messages,
      attendance: attendance,
      face_overrides: faceOverrides,
      student_overrides: studentOverrides,
      settings: readSettings_()
    });
  }

  return json_({
    ok: true,
    version: 5,
    sheet: SpreadsheetApp.getActiveSpreadsheet().getName(),
    ts: Date.now()
  });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var payload = JSON.parse(e.postData.contents);
    var action = payload.action || '';
    var d = payload.data || payload;
    var status = 'ok';

    if (action === 'upsertBanner') {
      status = upsertRow_(getBannersSheet_(), d.id, [
        d.id, d.title || '', d.subtitle || '', d.badge || '', d.cta_label || 'กดเพื่อไปต่อ',
        d.link_url || '#courses', d.open_new_tab ? 1 : 0, d.image_url || '',
        d.theme || 'mist', Number(d.sort_order || 1), d.is_active === false ? 0 : 1,
        d.image_only ? 1 : 0, nowStr_()
      ]);
    } else if (action === 'deleteBanner') {
      status = deleteById_(getBannersSheet_(), d.id);
    } else if (action === 'upsertCourse') {
      status = upsertRow_(getCoursesSheet_(), d.id, [
        d.id, d.code || '', d.title || '', d.level || '', d.category || 'วิชาพื้นฐาน',
        d.description || '', d.link_url || '', d.open_new_tab ? 1 : 0, d.image_url || '',
        d.theme || 'mist', Number(d.sort_order || 1), d.is_active === false ? 0 : 1, nowStr_()
      ]);
    } else if (action === 'deleteCourse') {
      status = deleteById_(getCoursesSheet_(), d.id);
    } else if (action === 'upsertLesson') {
      status = upsertRow_(getLessonsSheet_(), d.id, [
        d.id, d.course_id || '', d.title || '', d.summary || '', d.content || '',
        d.resource_url || '', d.resource_label || 'เปิดเอกสาร / ลิงก์เพิ่มเติม',
        d.duration || '', d.is_published === false ? 0 : 1, Number(d.created_at || Date.now()),
        d.image_url || '', d.slide_url || '', d.is_pinned ? 1 : 0,
        d.video_url || '', d.worksheet_url || '', d.quiz_url || '', Number(d.updated_at || 0)
      ]);
    } else if (action === 'deleteLesson') {
      status = deleteById_(getLessonsSheet_(), d.id);
    } else if (action === 'upsertSchedule') {
      status = upsertRow_(getSchedulesSheet_(), d.id, [
        d.id, d.title || '', d.course_id || '', d.due_date || '', d.category || 'ส่งงาน',
        d.note || '', d.link_url || '', d.is_active === false ? 0 : 1, Number(d.created_at || Date.now())
      ]);
    } else if (action === 'deleteSchedule') {
      status = deleteById_(getSchedulesSheet_(), d.id);
    } else if (action === 'upsertAnnouncement') {
      status = upsertRow_(getAnnouncementsSheet_(), d.id, [
        d.id, d.title || '', d.body || '', d.tag || 'ประกาศ', d.link_url || '',
        d.is_pinned ? 1 : 0, d.is_active === false ? 0 : 1, Number(d.created_at || Date.now())
      ]);
    } else if (action === 'deleteAnnouncement') {
      status = deleteById_(getAnnouncementsSheet_(), d.id);
    } else if (action === 'upsertUser') {
      status = upsertRow_(getUsersSheet_(), d.id, [
        d.id, d.username || '', d.pass_hash || '', d.role || 'student',
        d.display_name || '', d.classroom || '', d.email || '', Number(d.created_at || Date.now())
      ]);
    } else if (action === 'deleteUser') {
      status = deleteById_(getUsersSheet_(), d.id);
    } else if (action === 'addMessage') {
      status = upsertRow_(getMessagesSheet_(), d.id, [
        d.id, d.sender_name || '', d.sender_contact || '', d.subject || '',
        d.body || '', d.is_read ? 1 : 0, Number(d.created_at || Date.now())
      ]);
    } else if (action === 'markMessageRead') {
      var msh = getMessagesSheet_();
      var mrow = findRowById_(msh, d.id);
      if (mrow > 0) msh.getRange(mrow, 6).setValue(1);
      status = mrow > 0 ? 'updated' : 'not_found';
    } else if (action === 'deleteMessage') {
      status = deleteById_(getMessagesSheet_(), d.id);
    } else if (action === 'upsertAttendance') {
      status = upsertRow_(getAttendanceSheet_(), d.id, [
        d.id,
        String(d.date || ''),
        String(d.time || ''),
        String(d.course_id || ''),
        String(d.course_title || ''),
        String(d.room || ''),
        String(d.student_code || ''),
        d.student_no === '' || d.student_no === null || d.student_no === undefined ? '' : Number(d.student_no),
        String(d.student_name || ''),
        String(d.status || 'present'),
        String(d.method || 'face'),
        Number(d.confidence || 0),
        String(d.note || ''),
        String(d.recorded_by || ''),
        Number(d.updated_at || Date.now())
      ]);
    } else if (action === 'deleteAttendance') {
      status = deleteById_(getAttendanceSheet_(), d.id);
    } else if (action === 'upsertFaceOverride') {
      status = upsertRow_(getFaceOverridesSheet_(), String(d.code || ''), [
        String(d.code || ''),
        JSON.stringify({ d: d.d || [], w: d.w || [], u: d.u || [] }),
        JSON.stringify(d.g || null),
        String(d.photo || ''),
        Number(d.updated_at || Date.now())
      ]);
    } else if (action === 'upsertStudentOverride') {
      status = upsertRow_(getStudentOverridesSheet_(), String(d.code || ''), [
        String(d.code || ''),
        d.no === '' || d.no === null || d.no === undefined ? '' : Number(d.no),
        String(d.name || ''),
        String(d.room || ''),
        d.deleted ? 1 : 0,
        d.custom ? 1 : 0,
        String(d.photo || ''),
        Number(d.updated_at || Date.now())
      ]);
    } else if (action === 'deleteStudentOverride') {
      status = deleteById_(getStudentOverridesSheet_(), String(d.code || ''));
    } else if (action === 'saveSettings') {
      var ssh = getSettingsSheet_();
      var keys = Object.keys(d || {});
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        upsertRow_(ssh, k, [k, String(d[k] === null || d[k] === undefined ? '' : d[k]), nowStr_()]);
      }
      status = 'saved';
    } else if (action === 'seedAll') {
      if (d.banners && getBannersSheet_().getLastRow() < 2) {
        d.banners.forEach(function (b) {
          getBannersSheet_().appendRow([b.id, b.title, b.subtitle, b.badge, b.cta_label, b.link_url, b.open_new_tab ? 1 : 0, b.image_url || '', b.theme || 'mist', b.sort_order || 1, b.is_active === false ? 0 : 1, b.image_only ? 1 : 0, nowStr_()]);
        });
      }
      if (d.courses && getCoursesSheet_().getLastRow() < 2) {
        d.courses.forEach(function (c) {
          getCoursesSheet_().appendRow([c.id, c.code, c.title, c.level, c.category, c.description, c.link_url || '', c.open_new_tab ? 1 : 0, c.image_url || '', c.theme || 'mist', c.sort_order || 1, c.is_active === false ? 0 : 1, nowStr_()]);
        });
      }
      if (d.lessons && getLessonsSheet_().getLastRow() < 2) {
        d.lessons.forEach(function (l) {
          getLessonsSheet_().appendRow([l.id, l.course_id || '', l.title, l.summary, l.content, l.resource_url || '', l.resource_label || '', l.duration || '', l.is_published === false ? 0 : 1, l.created_at || Date.now(), l.image_url || '', l.slide_url || '', l.is_pinned ? 1 : 0, l.video_url || '', l.worksheet_url || '', l.quiz_url || '', l.updated_at || 0]);
        });
      }
      if (d.schedules && getSchedulesSheet_().getLastRow() < 2) {
        d.schedules.forEach(function (sc) {
          getSchedulesSheet_().appendRow([sc.id, sc.title || '', sc.course_id || '', sc.due_date || '', sc.category || 'ส่งงาน', sc.note || '', sc.link_url || '', sc.is_active === false ? 0 : 1, sc.created_at || Date.now()]);
        });
      }
      if (d.announcements && getAnnouncementsSheet_().getLastRow() < 2) {
        d.announcements.forEach(function (a) {
          getAnnouncementsSheet_().appendRow([a.id, a.title, a.body, a.tag, a.link_url || '', a.is_pinned ? 1 : 0, a.is_active === false ? 0 : 1, a.created_at || Date.now()]);
        });
      }
      if (d.users && getUsersSheet_().getLastRow() < 2) {
        d.users.forEach(function (u) {
          getUsersSheet_().appendRow([u.id, u.username, u.pass_hash, u.role, u.display_name, u.classroom || '', u.email || '', u.created_at || Date.now()]);
        });
      }
      if (d.settings && getSettingsSheet_().getLastRow() < 2) {
        var sks = Object.keys(d.settings);
        for (var j = 0; j < sks.length; j++) {
          getSettingsSheet_().appendRow([sks[j], String(d.settings[sks[j]] || ''), nowStr_()]);
        }
      }
      status = 'seeded';
    } else {
      return json_({ ok: false, error: 'Unknown action: ' + action });
    }

    return json_({ ok: true, version: 5, status: status, ts: Date.now() });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
