/**
 * Only needed if you choose STORAGE: 'sheets' in config.js.
 *
 * 1. Create a new Google Sheet (e.g. "XAI study data").
 * 2. Extensions → Apps Script. Delete what's there and paste this whole file. Save.
 * 3. Deploy → New deployment → type "Web app".
 *      Execute as: Me.   Who has access: Anyone.
 *    Deploy, authorise, and copy the Web app URL (ends in /exec).
 * 4. Paste that URL into SHEETS_URL in config.js and set STORAGE: 'sheets'.
 *
 * Each finished participant adds their rows to the "trials" tab. Only you can open the sheet;
 * the web app can only append rows, never read them.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const p = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName('trials') || ss.insertSheet('trials');
    if (sh.getLastRow() === 0) sh.appendRow(p.columns);
    if (p.rows && p.rows.length) sh.getRange(sh.getLastRow() + 1, 1, p.rows.length, p.columns.length).setValues(p.rows);
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}
