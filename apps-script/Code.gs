/**
 * เว็บไซต์พอร์ทัลคุณครู (Teacher Portal) — ตัวเชื่อม Google Sheets (Apps Script v1)
 * รองรับซิงก์ข้อมูล 2 ทางแบบเรียลไทม์ระหว่างหน้าเว็บ GitHub Pages และ Google Sheets:
 * - แบนเนอร์กดไปต่อ (หัวข้อ, คำอธิบาย, ลิงก์ปลายทาง, รูปภาพ, ลำดับ)
 * - รายวิชา, เนื้อหาบทเรียน, แถบประกาศ
 * - สมัครสมาชิก/บัญชีผู้ใช้, กล่องข้อความติดต่อคุณครู, และการตั้งค่าเว็บไซต์
 *
 * วิธีติดตั้ง (ทำครั้งเดียว ใช้เวลา 2 นาที):
 * 1. สร้างหรือเปิด Google Sheet ใหม่ -> เมนู ส่วนขยาย (Extensions) -> Apps Script
 * 2. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดนี้ลงไป -> กดบันทึก (Ctrl+S)
 * 3. กด ทำให้ใช้งานได้ (Deploy) -> การทำให้ใช้งานได้รายการใหม่ (New deployment)
 *    - ประเภท: เว็บแอป (Web app)
 *    - เรียกใช้ในฐานะ (Execute as): ฉัน (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง (Who has access): ทุกคน (Anyone)
 * 4. กด อนุญาตสิทธิ์ (Authorize) แล้วคัดลอก URL ที่ลงท้ายด้วย /exec
 * 5. นำ URL ไปวางในหน้าเว็บ -> เมนู หลังบ้าน -> ตั้งค่า & Google Sheets -> กด บันทึกและเชื่อมต่อ
 */

var TZ = 'Asia/Bangkok';
var SHEETS = {
  BANNERS: 'แบนเนอร์',
  COURSES: 'รายวิชา',
  LESSONS: 'เนื้อหา',
  ANNOUNCEMENTS: 'ประกาศ',
  USERS: 'ผู้ใช้งาน',
  MESSAGES: 'ข้อความติดต่อ',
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
      .setBackground(bg || '#0f766e')
      .setFontColor('#ffffff');
    sh.setFrozenRows(1);
  }
  return sh;
}

function getBannersSheet_() {
  return getSheet_(SHEETS.BANNERS, [
    'id', 'title', 'subtitle', 'badge', 'cta_label', 'link_url',
    'open_new_tab', 'image_url', 'theme', 'sort_order', 'is_active', 'updated_at'
  ], '#0f766e');
}

function getCoursesSheet_() {
  return getSheet_(SHEETS.COURSES, [
    'id', 'code', 'title', 'level', 'category', 'description',
    'link_url', 'open_new_tab', 'image_url', 'theme', 'sort_order', 'is_active', 'updated_at'
  ], '#0369a1');
}

function getLessonsSheet_() {
  return getSheet_(SHEETS.LESSONS, [
    'id', 'course_id', 'title', 'summary', 'content', 'resource_url',
    'resource_label', 'duration', 'is_published', 'created_at'
  ], '#1e3a5f');
}

function getAnnouncementsSheet_() {
  return getSheet_(SHEETS.ANNOUNCEMENTS, [
    'id', 'title', 'body', 'tag', 'link_url', 'is_pinned', 'is_active', 'created_at'
  ], '#b45309');
}

function getUsersSheet_() {
  return getSheet_(SHEETS.USERS, [
    'id', 'username', 'pass_hash', 'role', 'display_name', 'classroom', 'email', 'created_at'
  ], '#334155');
}

function getMessagesSheet_() {
  return getSheet_(SHEETS.MESSAGES, [
    'id', 'sender_name', 'sender_contact', 'subject', 'body', 'is_read', 'created_at'
  ], '#4338ca');
}

function getSettingsSheet_() {
  return getSheet_(SHEETS.SETTINGS, ['key', 'value', 'updated_at'], '#0f172a');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function nowStr_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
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
        open_new_tab: b.open_new_tab === true || b.open_new_tab === 1 || String(b.open_new_tab) === 'true' || String(b.open_new_tab) === '1',
        image_url: String(b.image_url || ''),
        theme: String(b.theme || 'emerald'),
        sort_order: Number(b.sort_order || 1),
        is_active: !(b.is_active === false || b.is_active === 0 || String(b.is_active) === 'false' || String(b.is_active) === '0')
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
        open_new_tab: c.open_new_tab === true || c.open_new_tab === 1 || String(c.open_new_tab) === 'true' || String(c.open_new_tab) === '1',
        image_url: String(c.image_url || ''),
        theme: String(c.theme || 'emerald'),
        sort_order: Number(c.sort_order || 1),
        is_active: !(c.is_active === false || c.is_active === 0 || String(c.is_active) === 'false' || String(c.is_active) === '0')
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
        is_published: !(l.is_published === false || l.is_published === 0 || String(l.is_published) === 'false' || String(l.is_published) === '0'),
        created_at: Number(l.created_at || Date.now())
      };
    });
    var announcements = readTable_(getAnnouncementsSheet_()).map(function (a) {
      return {
        id: String(a.id),
        title: String(a.title || ''),
        body: String(a.body || ''),
        tag: String(a.tag || 'ประกาศ'),
        link_url: String(a.link_url || ''),
        is_pinned: a.is_pinned === true || a.is_pinned === 1 || String(a.is_pinned) === 'true' || String(a.is_pinned) === '1',
        is_active: !(a.is_active === false || a.is_active === 0 || String(a.is_active) === 'false' || String(a.is_active) === '0'),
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
        is_read: m.is_read === true || m.is_read === 1 || String(m.is_read) === 'true' || String(m.is_read) === '1',
        created_at: Number(m.created_at || Date.now())
      };
    });

    return json_({
      ok: true,
      version: 1,
      ts: Date.now(),
      sheet: SpreadsheetApp.getActiveSpreadsheet().getName(),
      banners: banners,
      courses: courses,
      lessons: lessons,
      announcements: announcements,
      users: users,
      messages: messages,
      settings: readSettings_()
    });
  }

  return json_({
    ok: true,
    version: 1,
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
        d.theme || 'emerald', Number(d.sort_order || 1), d.is_active === false ? 0 : 1, nowStr_()
      ]);
    } else if (action === 'deleteBanner') {
      status = deleteById_(getBannersSheet_(), d.id);
    } else if (action === 'upsertCourse') {
      status = upsertRow_(getCoursesSheet_(), d.id, [
        d.id, d.code || '', d.title || '', d.level || '', d.category || 'วิชาพื้นฐาน',
        d.description || '', d.link_url || '', d.open_new_tab ? 1 : 0, d.image_url || '',
        d.theme || 'emerald', Number(d.sort_order || 1), d.is_active === false ? 0 : 1, nowStr_()
      ]);
    } else if (action === 'deleteCourse') {
      status = deleteById_(getCoursesSheet_(), d.id);
    } else if (action === 'upsertLesson') {
      status = upsertRow_(getLessonsSheet_(), d.id, [
        d.id, d.course_id || '', d.title || '', d.summary || '', d.content || '',
        d.resource_url || '', d.resource_label || 'เปิดเอกสาร / ลิงก์เพิ่มเติม',
        d.duration || '', d.is_published === false ? 0 : 1, Number(d.created_at || Date.now())
      ]);
    } else if (action === 'deleteLesson') {
      status = deleteById_(getLessonsSheet_(), d.id);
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
    } else if (action === 'saveSettings') {
      var ssh = getSettingsSheet_();
      var keys = Object.keys(d || {});
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        upsertRow_(ssh, k, [k, String(d[k] === null || d[k] === undefined ? '' : d[k]), nowStr_()]);
      }
      status = 'saved';
    } else if (action === 'seedAll') {
      // Initial push from client when spreadsheet is brand new
      if (d.banners && getBannersSheet_().getLastRow() < 2) {
        d.banners.forEach(function (b) {
          getBannersSheet_().appendRow([b.id, b.title, b.subtitle, b.badge, b.cta_label, b.link_url, b.open_new_tab ? 1 : 0, b.image_url || '', b.theme || 'emerald', b.sort_order || 1, b.is_active === false ? 0 : 1, nowStr_()]);
        });
      }
      if (d.courses && getCoursesSheet_().getLastRow() < 2) {
        d.courses.forEach(function (c) {
          getCoursesSheet_().appendRow([c.id, c.code, c.title, c.level, c.category, c.description, c.link_url || '', c.open_new_tab ? 1 : 0, c.image_url || '', c.theme || 'emerald', c.sort_order || 1, c.is_active === false ? 0 : 1, nowStr_()]);
        });
      }
      if (d.lessons && getLessonsSheet_().getLastRow() < 2) {
        d.lessons.forEach(function (l) {
          getLessonsSheet_().appendRow([l.id, l.course_id || '', l.title, l.summary, l.content, l.resource_url || '', l.resource_label || '', l.duration || '', l.is_published === false ? 0 : 1, l.created_at || Date.now()]);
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

    return json_({ ok: true, status: status, ts: Date.now() });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
