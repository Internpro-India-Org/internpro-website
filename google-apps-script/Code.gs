/**
 * InternPro India application receiver.
 * Web App: Execute as Me; access: Anyone.
 * Required Script Properties:
 * GOOGLE_SHEETS_WEBHOOK_SECRET, SPREADSHEET_ID, SHEET_NAME
 *
 * Email acknowledgements are sent by the Google account that owns this script.
 */

function doGet() {
  return ContentService
    .createTextOutput("InternPro India application receiver is active.")
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var props = PropertiesService.getScriptProperties();

    if (!payload.secret || payload.secret !== props.getProperty("GOOGLE_SHEETS_WEBHOOK_SECRET")) {
      return output({ ok: false, error: "Unauthorized" });
    }

    var app = payload.application || {};
    if (!app.id || !app.full_name || !app.email) {
      return output({ ok: false, error: "Invalid application payload" });
    }

    lock.waitLock(10000);

    var spreadsheet = SpreadsheetApp.openById(props.getProperty("SPREADSHEET_ID"));
    var sheetName = props.getProperty("SHEET_NAME") || "Applications";
    var sheet = spreadsheet.getSheetByName(sheetName) || spreadsheet.insertSheet(sheetName);

    var headers = [
      "Application ID", "Submitted At", "Full Name", "Email", "Mobile",
      "College / University", "Qualification", "Current Year", "Programme",
      "Additional Message", "Consent"
    ];

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
    }

    var existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var sourceHeader = existingHeaders.indexOf("Where did you hear about INTERNPRO INDIA?") !== -1
      ? "Where did you hear about INTERNPRO INDIA?"
      : (existingHeaders.indexOf("Source of Application") !== -1
        ? "Source of Application"
        : "Where did you hear about INTERNPRO INDIA?");

    ensureHeader(sheet, existingHeaders, sourceHeader);
    ensureHeader(sheet, existingHeaders, "Acknowledgement Email Status");
    ensureHeader(sheet, existingHeaders, "Acknowledgement Email Sent At");

    // If Cloudflare retries, never append a second application row.
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
      var existingIndex = ids.indexOf(app.id);
      if (existingIndex !== -1) {
        var existingRow = existingIndex + 2;
        var statusColumn = getColumn(sheet, "Acknowledgement Email Status");
        var status = String(sheet.getRange(existingRow, statusColumn).getValue() || "");
        // Only retry rows explicitly marked pending/failed by this email workflow.
        if (status === "PENDING" || status.indexOf("FAILED:") === 0) {
          sendAndRecordAcknowledgement(sheet, existingRow, app);
        }
        return output({ ok: true, duplicate: true });
      }
    }

    var rowData = {
      "Application ID": app.id,
      "Submitted At": app.created_at || new Date().toISOString(),
      "Full Name": safeCell(app.full_name),
      "Email": safeCell(app.email),
      "Mobile": safeCell(app.phone),
      "College / University": safeCell(app.college),
      "Qualification": safeCell(app.qualification),
      "Current Year": safeCell(app.current_year),
      "Programme": safeCell(app.programme),
      "Additional Message": safeCell(app.message),
      "Consent": app.consent ? "Yes" : "No"
    };
    rowData[sourceHeader] = safeCell(app.source_of_application || app.source);

    var currentHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    var newRow = currentHeaders.map(function(header) {
      if (header === "Acknowledgement Email Status") return "PENDING";
      if (header === "Acknowledgement Email Sent At") return "";
      return rowData[header] !== undefined ? rowData[header] : "";
    });

    sheet.appendRow(newRow);
    sendAndRecordAcknowledgement(sheet, sheet.getLastRow(), app);

    // Email failure is recorded in the sheet; it must not undo the saved application.
    return output({ ok: true });
  } catch (err) {
    return output({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function ensureHeader(sheet, headers, name) {
  if (headers.indexOf(name) === -1) {
    var column = sheet.getLastColumn() + 1;
    sheet.getRange(1, column).setValue(name);
    headers.push(name);
  }
}

function getColumn(sheet, name) {
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var index = headers.indexOf(name);
  if (index === -1) throw new Error("Missing sheet column: " + name);
  return index + 1;
}

function sendAndRecordAcknowledgement(sheet, row, app) {
  var statusColumn = getColumn(sheet, "Acknowledgement Email Status");
  var sentAtColumn = getColumn(sheet, "Acknowledgement Email Sent At");

  try {
    sendAcknowledgementEmail(app);
    sheet.getRange(row, statusColumn).setValue("SENT");
    sheet.getRange(row, sentAtColumn).setValue(new Date());
  } catch (err) {
    sheet.getRange(row, statusColumn).setValue("FAILED: " + String(err && err.message || err).slice(0, 300));
  }
}

function sendAcknowledgementEmail(app) {
  var name = String(app.full_name || "Applicant");
  var programme = String(app.programme || "the internship programme");
  var subject = "We received your application – INTERNPRO INDIA";
  var body =
    "Hello " + name + ",\n\n" +
    "Thank you for applying to INTERNPRO INDIA for " + programme + ". " +
    "We have successfully received your application.\n\n" +
    "Our team will review the details you submitted. If your profile is shortlisted for the next stage, " +
    "we will contact you with further instructions. Please keep an eye on your email.\n\n" +
    "This message confirms receipt of your application; it is not an offer or confirmation of selection.\n\n" +
    "Regards,\nINTERNPRO INDIA\ninternproindia@gmail.com";

  MailApp.sendEmail({
    to: String(app.email),
    subject: subject,
    body: body,
    name: "INTERNPRO INDIA",
    replyTo: "internproindia@gmail.com"
  });
}

// Run once manually from the editor to grant the email permission.
// This only checks quota; it does not send a message.
function authorizeEmailSending() {
  Logger.log("Remaining daily email recipients: " + MailApp.getRemainingDailyQuota());
}

// Run manually if any new acknowledgement is marked FAILED.
function retryFailedAcknowledgementEmails() {
  var props = PropertiesService.getScriptProperties();
  var spreadsheet = SpreadsheetApp.openById(props.getProperty("SPREADSHEET_ID"));
  var sheet = spreadsheet.getSheetByName(props.getProperty("SHEET_NAME") || "Applications");
  if (!sheet || sheet.getLastRow() < 2) return;

  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var statusColumn = headers.indexOf("Acknowledgement Email Status") + 1;
  var emailColumn = headers.indexOf("Email") + 1;
  var nameColumn = headers.indexOf("Full Name") + 1;
  var programmeColumn = headers.indexOf("Programme") + 1;
  var idColumn = headers.indexOf("Application ID") + 1;
  if (!statusColumn || !emailColumn || !nameColumn || !programmeColumn || !idColumn) {
    throw new Error("Required application or acknowledgement columns are missing.");
  }

  for (var row = 2; row <= sheet.getLastRow(); row++) {
    var status = String(sheet.getRange(row, statusColumn).getValue() || "");
    if (status === "PENDING" || status.indexOf("FAILED:") === 0) {
      sendAndRecordAcknowledgement(sheet, row, {
        id: sheet.getRange(row, idColumn).getValue(),
        email: sheet.getRange(row, emailColumn).getValue(),
        full_name: sheet.getRange(row, nameColumn).getValue(),
        programme: sheet.getRange(row, programmeColumn).getValue()
      });
    }
  }
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("InternPro Tools")
    .addItem("Retry failed acknowledgement emails", "retryFailedAcknowledgementEmails")
    .addToUi();
}

function safeCell(value) {
  var text = String(value == null ? "" : value);
  // Prevent spreadsheet formula injection from submitted text.
  return /^[=+@-]/.test(text) ? "'" + text : text;
}

function output(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
