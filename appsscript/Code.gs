/**
 * Google Apps Script — Alan & Sneha RSVP
 * =========================================
 * Spreadsheet : Alan-Sneha RSVP
 * Sheet name  : RSVP
 *
 * HOW TO DEPLOY
 * -------------
 * 1. Open Google Sheets -> create a spreadsheet named:
 *       Alan-Sneha RSVP
 *    Rename the first tab to:
 *       RSVP
 *
 * 2. Go to Extensions -> Apps Script.
 *
 * 3. Delete any existing code in Code.gs and paste ALL of this file.
 *
 * 4. Save (Ctrl+S / Cmd+S).
 *
 * 5. Click "Deploy" -> "New deployment":
 *       Type            : Web app
 *       Execute as      : Me
 *       Who has access  : Anyone
 *    Click "Deploy" and authorize when prompted.
 *
 * 6. Copy the Web App URL (ends with /exec).
 *
 * 7. Open js/main.js and replace:
 *       var SCRIPT_URL = 'YOUR_APPS_SCRIPT_WEB_APP_URL_HERE';
 *    with your copied Web App URL.
 *
 * RE-DEPLOYING AFTER CODE CHANGES
 * --------------------------------
 * After any edit to Code.gs, create a NEW deployment
 * (Deploy -> New deployment) so the live URL runs the updated code.
 */

var HEADERS = ['Timestamp', 'Name', 'Phone', 'Guests', 'Attending', 'Note'];

/**
 * Returns the RSVP sheet, creating headers on first run.
 */
function getSheet() {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('RSVP') || ss.insertSheet('RSVP');

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);

    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold')
               .setBackground('#2E4E2E')
               .setFontColor('#FFFFFF')
               .setHorizontalAlignment('center');

    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 180); // Timestamp
    sheet.setColumnWidth(2, 200); // Name
    sheet.setColumnWidth(3, 150); // Phone
    sheet.setColumnWidth(4, 90);  // Guests
    sheet.setColumnWidth(5, 210); // Attending
    sheet.setColumnWidth(6, 360); // Note
  }

  return sheet;
}

/**
 * GET health check — visit the Web App URL in a browser to verify deployment.
 */
function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ result: 'ok', info: 'RSVP endpoint is live.' }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * POST handler — saves an RSVP submission from the website form.
 */
function doPost(e) {
  try {
    var data = {};

    if (e && e.parameter) {
      Object.keys(e.parameter).forEach(function (k) {
        data[k] = e.parameter[k];
      });
    }

    if (!data.name && e && e.postData && e.postData.contents) {
      try {
        var json = JSON.parse(e.postData.contents);
        Object.keys(json).forEach(function (k) {
          data[k] = json[k];
        });
      } catch (ignore) {
        e.postData.contents.split('&').forEach(function (pair) {
          var eq = pair.indexOf('=');
          if (eq !== -1) {
            var k = decodeURIComponent(pair.slice(0, eq).replace(/\+/g, ' '));
            var v = decodeURIComponent(pair.slice(eq + 1).replace(/\+/g, ' '));
            data[k] = v;
          }
        });
      }
    }

    var sheet = getSheet();

    sheet.appendRow([
      data.timestamp || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      data.name      || '',
      data.phone     || '',
      data.guests    || '',
      data.attending || '',
      data.wish      || ''
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ result: 'success' }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ result: 'error', message: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
