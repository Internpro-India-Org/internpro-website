/**
 * Deploy as a Web App: Execute as Me; access: Anyone.
 * Set Script Property GOOGLE_SHEETS_WEBHOOK_SECRET to the same random value
 * configured as the Cloudflare Worker secret.
 * Set SPREADSHEET_ID and SHEET_NAME as Script Properties.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var props = PropertiesService.getScriptProperties();
    if (!payload.secret || payload.secret !== props.getProperty("GOOGLE_SHEETS_WEBHOOK_SECRET")) {
      return output({ ok: false, error: "Unauthorized" });
    }
    if (payload.quoteNotification) {
      return sendQuoteNotification(payload.quoteNotification, props, lock);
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
      "Additional Message", "Consent", "Where did you hear about INTERNPRO INDIA?"
    ];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
    } else {
      // Add the new source column to existing sheets without disturbing old data.
      var existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      if (existingHeaders.indexOf("Where did you hear about INTERNPRO INDIA?") === -1) {
        sheet.getRange(1, sheet.getLastColumn() + 1).setValue("Where did you hear about INTERNPRO INDIA?");
      }
    }

    // Prevent duplicate rows when Cloudflare retries an unsuccessful sync.
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat();
      if (ids.indexOf(app.id) !== -1) return output({ ok: true, duplicate: true });
    }

    sheet.appendRow([
      app.id, app.created_at || new Date().toISOString(), safeCell(app.full_name),
      safeCell(app.email), safeCell(app.phone), safeCell(app.college),
      safeCell(app.qualification), safeCell(app.current_year), safeCell(app.programme),
      safeCell(app.message), app.consent ? "Yes" : "No",
      safeCell(app.source_of_application)
    ]);
    return output({ ok: true });
  } catch (err) {
    return output({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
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

/** Send a new Free Quote alert and deduplicate retries by quote ID. */
function sendQuoteNotification(quote, props, lock) {
  if (!quote.id || !quote.full_name || !quote.email || !quote.service) return output({ok:false,error:'Invalid quote notification payload'});
  lock.waitLock(10000);
  var spreadsheet = SpreadsheetApp.openById(props.getProperty('SPREADSHEET_ID'));
  var log = spreadsheet.getSheetByName('Quote Notifications') || spreadsheet.insertSheet('Quote Notifications');
  if (log.getLastRow() === 0) log.appendRow(['Quote ID','Email sent at']);
  var lastRow = log.getLastRow();
  if (lastRow > 1) { var ids = log.getRange(2,1,lastRow-1,1).getValues().flat(); if (ids.indexOf(quote.id) !== -1) return output({ok:true,duplicate:true}); }
  var recipient = props.getProperty('QUOTE_NOTIFICATION_EMAIL') || 'internproindia@gmail.com';
  var subject = 'New Free Quote Request — ' + quote.service;
  var body = ['A new Free Quote request has been submitted on INTERNPRO INDIA.','', 'Name: '+quote.full_name,'Business: '+(quote.business_name||'Not provided'),'Email: '+quote.email,'Phone / WhatsApp: '+(quote.phone||'Not provided'),'Service: '+quote.service,'','Project requirement:',quote.project_details||'','','Quote ID: '+quote.id,'Received: '+(quote.created_at||new Date().toISOString()),'','Open Supabase → Table Editor → quote_requests to manage this lead.'].join('\n');
  var html = '<h2>New Free Quote Request</h2><p>A new business enquiry has arrived for INTERNPRO INDIA.</p><table cellpadding="6" cellspacing="0"><tr><td><b>Name</b></td><td>'+htmlEscape(quote.full_name)+'</td></tr><tr><td><b>Business</b></td><td>'+htmlEscape(quote.business_name||'Not provided')+'</td></tr><tr><td><b>Email</b></td><td>'+htmlEscape(quote.email)+'</td></tr><tr><td><b>Phone</b></td><td>'+htmlEscape(quote.phone||'Not provided')+'</td></tr><tr><td><b>Service</b></td><td>'+htmlEscape(quote.service)+'</td></tr></table><h3>Project requirement</h3><p>'+htmlEscape(quote.project_details||'').replace(/\n/g,'<br>')+'</p><p><small>Quote ID: '+htmlEscape(quote.id)+'</small></p>';
  MailApp.sendEmail({to:recipient,subject:subject,body:body,htmlBody:html,name:'INTERNPRO INDIA'});
  log.appendRow([quote.id,new Date()]);
  return output({ok:true});
}

function htmlEscape(value) {
  return String(value==null?'':value).replace(/[&<>"']/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];});
}
