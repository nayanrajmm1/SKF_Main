const DESCRIPTION_CONFIG = {
  spreadsheetId: '1BGBEFQcj_FhCMSBeEY4LpJiYQd97wboWo5ijWmJFkGg',
  sheetGid: 556647524,
};

function fillHindiDescriptions() {
  const spreadsheet = SpreadsheetApp.openById(DESCRIPTION_CONFIG.spreadsheetId);
  const sheet = spreadsheet.getSheets().find(item => item.getSheetId() === DESCRIPTION_CONFIG.sheetGid);
  if (!sheet) {
    throw new Error(`Sheet with gid ${DESCRIPTION_CONFIG.sheetGid} not found.`);
  }

  const data = sheet.getDataRange().getValues();
  if (!data.length) {
    throw new Error('Sheet is empty.');
  }

  const headers = data[0].map(value => String(value).trim());
  const descriptionIndex = headers.indexOf('description');
  const descriptionHiIndex = headers.indexOf('description_hi');

  if (descriptionIndex === -1) {
    throw new Error('Missing required column: description');
  }

  if (descriptionHiIndex === -1) {
    throw new Error('Missing required column: description_hi');
  }

  const startRow = 2;
  const numRows = Math.max(sheet.getLastRow() - 1, 0);
  if (!numRows) {
    Logger.log('No product rows found.');
    return;
  }

  for (let row = startRow; row < startRow + numRows; row += 1) {
    const descriptionCell = sheet.getRange(row, descriptionIndex + 1).getA1Notation();
    const targetCell = sheet.getRange(row, descriptionHiIndex + 1);
    targetCell.setFormula(`=IF(LEN(${descriptionCell})=0,"",GOOGLETRANSLATE(${descriptionCell},"en","hi"))`);
  }

  Logger.log(`Applied Hindi description formulas to ${numRows} rows.`);
}
