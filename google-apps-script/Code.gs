/**
 * Google Apps Script (Code.gs) สำหรับเชื่อมต่อระบบประเมินโรคซึมเศร้า 9Q กับ Google Sheets
 * วิธีใช้งาน:
 * 1. สร้าง Google Sheet ใหม่ แล้วเปิดเมนู ส่วนขยาย (Extensions) > Apps Script
 * 2. วางโค้ดนี้ลงในไฟล์ Code.gs แล้วกดบันทึก
 * 3. กดปุ่ม การทำให้ใช้งานได้ (Deploy) > รายการใหม่ (New deployment)
 * 4. เลือกประเภท "เว็บแอป" (Web app) ตั้งค่าผู้มีสิทธิ์เข้าถึงเป็น "ทุกคน" (Anyone)
 * 5. คัดลอก URL ของ Web app มาเชื่อมต่อในเว็บแอปพลิเคชัน หรือตั้งค่าใน GOOGLE_SHEETS_WEBHOOK_URL
 */

function getOrCreateSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var memberSheet = ss.getSheetByName('member');
  if (!memberSheet) {
    memberSheet = ss.insertSheet('member', 0);
    memberSheet.appendRow([
      'member_id',
      'Email',
      'Prefix',
      'first_name',
      'last_name',
      'birth_date',
      'created_at',
    ]);
    memberSheet.getRange('A1:G1').setFontWeight('bold').setBackground('#fef08a');
  }

  var logSheet = ss.getSheetByName('ASSESSMENT_LOG');
  if (!logSheet) {
    logSheet = ss.insertSheet('ASSESSMENT_LOG', 1);
    logSheet.appendRow([
      'log_id',
      'Email',
      'date_time',
      'q1',
      'q2',
      'q3',
      'q4',
      'q5',
      'q6',
      'q7',
      'q8',
      'q9',
      'total_score',
      'result_text',
    ]);
    logSheet.getRange('A1:N1').setFontWeight('bold').setBackground('#fef08a');
  }

  return { ss: ss, memberSheet: memberSheet, logSheet: logSheet };
}

function ensureMemberRow(memberSheet, m) {
  if (!m || !m.Email) return;
  var values = memberSheet.getDataRange().getValues();
  var targetEmail = String(m.Email).toLowerCase();
  for (var i = 1; i < values.length; i++) {
    if (String(values[i][1]).toLowerCase() === targetEmail) {
      return;
    }
  }
  memberSheet.appendRow([
    m.member_id,
    m.Email,
    m.Prefix,
    m.first_name,
    m.last_name,
    m.birth_date_masked || '********',
    m.created_at,
  ]);
}

function doGet(e) {
  var sheets = getOrCreateSheets();
  var action = (e && e.parameter && e.parameter.action) || 'ping';

  if (action === 'ping') {
    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        spreadsheetName: sheets.ss.getName(),
        memberCount: Math.max(0, sheets.memberSheet.getLastRow() - 1),
        assessmentCount: Math.max(0, sheets.logSheet.getLastRow() - 1),
      })
    ).setMimeType(ContentService.MimeType.JSON);
  }

  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(10000);
  try {
    var payload = JSON.parse(e.postData.contents);
    var sheets = getOrCreateSheets();

    if (payload.action === 'appendMember' && payload.member) {
      ensureMemberRow(sheets.memberSheet, payload.member);
      return ContentService.createTextOutput(
        JSON.stringify({ ok: true, spreadsheetName: sheets.ss.getName() })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'appendAssessment' && payload.assessment) {
      if (payload.member) {
        ensureMemberRow(sheets.memberSheet, payload.member);
      }
      var a = payload.assessment;
      sheets.logSheet.appendRow([
        a.log_id,
        a.Email,
        a.date_time,
        a.q1,
        a.q2,
        a.q3,
        a.q4,
        a.q5,
        a.q6,
        a.q7,
        a.q8,
        a.q9,
        a.total_score,
        a.result_text,
      ]);
      return ContentService.createTextOutput(
        JSON.stringify({ ok: true, spreadsheetName: sheets.ss.getName() })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    if (payload.action === 'syncAll') {
      var members = payload.members || [];
      var assessments = payload.assessments || [];

      var existingMembers = {};
      var mValues = sheets.memberSheet.getDataRange().getValues();
      for (var i = 1; i < mValues.length; i++) {
        existingMembers[String(mValues[i][1]).toLowerCase()] = true;
      }
      members.forEach(function (m) {
        if (!existingMembers[String(m.Email).toLowerCase()]) {
          sheets.memberSheet.appendRow([
            m.member_id,
            m.Email,
            m.Prefix,
            m.first_name,
            m.last_name,
            m.birth_date_masked || '********',
            m.created_at,
          ]);
        }
      });

      var existingLogs = {};
      var lValues = sheets.logSheet.getDataRange().getValues();
      for (var j = 1; j < lValues.length; j++) {
        existingLogs[String(lValues[j][0])] = true;
      }
      assessments.forEach(function (a) {
        if (!existingLogs[String(a.log_id)]) {
          sheets.logSheet.appendRow([
            a.log_id,
            a.Email,
            a.date_time,
            a.q1,
            a.q2,
            a.q3,
            a.q4,
            a.q5,
            a.q6,
            a.q7,
            a.q8,
            a.q9,
            a.total_score,
            a.result_text,
          ]);
        }
      });

      return ContentService.createTextOutput(
        JSON.stringify({
          ok: true,
          spreadsheetName: sheets.ss.getName(),
        })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: 'Unknown action' })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    if (lock.hasLock()) {
      lock.releaseLock();
    }
  }
}
