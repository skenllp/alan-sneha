/**
 * Google Apps Script — Alan & Sneha RSVP
 * =========================================
 * Spreadsheet : Alan-Sneha RSVP
 * Sheet name  : RSVP
 *
 * HOW TO DEPLOY
 * -------------
 * 1. Open Google Sheets → create a spreadsheet named exactly:
 *       Alan-Sneha RSVP
 *    Rename the first tab to:
 *       RSVP
 *
 * 2. In the spreadsheet go to:
 *       Extensions → Apps Script
 *
 * 3. Delete any existing code in Code.gs and paste ALL of this file.
 *
 * 4. Save (Ctrl+S / Cmd+S).
 *
 * 5. Click "Deploy" → "New deployment":
 *       Type            : Web app
 *       Execute as      : Me
 *       Who has access  : Anyone
 *    Click "Deploy", grant permissions when prompted.
 *
 * 6. Copy the Web App URL shown after deployment.
 *
 * 7. Open  js/main.js  in the wedding project and replace:
 *       var SCRIPT_URL = 'YOUR_APPS_SCRIPT_WEB_APP_URL_HERE';
 *    with:
 *       var SCRIPT_URL = 'https://script.google.com/macros/s/XXXX.../exec';
 *    (paste the URL you copied in step 6 between the quotes)
 *
 * 8. Save main.js and you're done!
 *
 * RE-DEPLOYING AFTER CODE CHANGES
 * --------------------------------
 * After any code change you must create a NEW deployment
 * (Deploy → New deployment) — editing an existing one won't update the live URL.
 */

/* ── Sheet column headers (written on first run) ─────────────────────────── */
var HEADERS = ['Timestamp', 'Name', 'Phone', 'Guests', 'Attending', 'Wish'];

/* ─────────────────────────────────────────────────────────────────────────── */

/**
 * Returns the RSVP sheet, creating headers if the sheet is empty.
 */
function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  /* Support standalone Apps Script projects (not bound to a Sheet) */
  if (!ss) {
    var props   = PropertiesService.getScriptProperties();
    var sheetId = props.getProperty('SPREADSHEET_ID');
    if (sheetId) {
      ss = SpreadsheetApp.openById(sheetId);
    } else {
      ss = SpreadsheetApp.create('Alan-Sneha RSVP');
      props.setProperty('SPREADSHEET_ID', ss.getId());
    }
  }

  var sheet = ss.getSheetByName('RSVP') || ss.getSheets()[0];
  if (sheet.getName() !== 'RSVP') {
    sheet.setName('RSVP');
  }

  /* Write headers if this is the first row */
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);

    /* Style the header row */
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold')
               .setBackground('#2E4E2E')
               .setFontColor('#FFFFFF')
               .setHorizontalAlignment('center');

    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 180); // Timestamp
    sheet.setColumnWidth(2, 200); // Name
    sheet.setColumnWidth(3, 150); // Phone
    sheet.setColumnWidth(4, 80);  // Guests
    sheet.setColumnWidth(5, 130); // Attending
    sheet.setColumnWidth(6, 380); // Wish
  }

  return sheet;
}

/* ─────────────────────────────────────────────────────────────────────────── */

/**
 * Handles GET requests.
 * ?action=getWishes  →  returns all wishes as JSON for the Wishes Wall.
 */
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || '';

  if (action === 'getWishes') {
    return getWishesResponse();
  }

  /* Default: return a simple OK so the URL is clearly working */
  return ContentService
    .createTextOutput(JSON.stringify({ result: 'ok', info: 'RSVP endpoint is live.' }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Handles POST requests — saves a new RSVP row.
 * Accepts application/x-www-form-urlencoded (sent by the website via no-cors fetch).
 */
function doPost(e) {
  try {
    var data = {};

    /* 1. Standard form POST / query params */
    if (e && e.parameter && (e.parameter.name || e.parameter.phone)) {
      data = e.parameter;
    }

    /* 2. URL-encoded form body */
    if (!data.name && e && e.postData && e.postData.contents) {
      e.postData.contents.split('&').forEach(function (pair) {
        var idx = pair.indexOf('=');
        if (idx > -1) {
          var key = pair.slice(0, idx);
          var val = pair.slice(idx + 1);
          data[decodeURIComponent(key.replace(/\+/g, ' '))] =
            decodeURIComponent(val.replace(/\+/g, ' '));
        }
      });
    }

    /* 3. Fallback: JSON body */
    if (!data.name && e && e.postData && e.postData.contents) {
      try { data = JSON.parse(e.postData.contents); } catch (ignore) {}
    }

    var sheet = getSheet();

    sheet.appendRow([
      data.timestamp  || new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      data.name       || '',
      data.phone      || '',
      data.guests     || '',
      data.attending  || '',
      data.wish       || ''
    ]);

    sheet.autoResizeColumn(6);

    return ContentService
      .createTextOutput(JSON.stringify({ result: 'success' }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ result: 'error', message: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Reads all rows with a non-empty Wish column and returns them as JSON.
 * Only name and wish are exposed publicly (no phone numbers).
 */
function getWishesResponse() {
  try {
    var sheet = getSheet();
    var lastRow = sheet.getLastRow();

    if (lastRow <= 1) {
      /* No data rows yet */
      return buildJsonResponse({ wishes: [] });
    }

    /* Columns: 1=Timestamp, 2=Name, 3=Phone, 4=Guests, 5=Attending, 6=Wish */
    var data   = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
    var wishes = [];

    data.forEach(function (row) {
      var wish = String(row[5] || '').trim();
      var name = String(row[1] || '').trim();
      if (wish && name) {
        wishes.push({ name: name, wish: wish });
      }
    });

    /* Reverse so newest wishes appear first */
    wishes.reverse();

    return buildJsonResponse({ wishes: wishes });

  } catch (err) {
    return buildJsonResponse({ wishes: [], error: err.message });
  }
}

function buildJsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
