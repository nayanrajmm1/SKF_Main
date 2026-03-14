const CONFIG = {
  spreadsheetId: '1BGBEFQcj_FhCMSBeEY4LpJiYQd97wboWo5ijWmJFkGg',
  sheetGid: 556647524,
  driveRootFolderId: '1LZ2SRlOva3yML7hx3IxXW32Yfw1i9iRG',
  imageColumns: ['image1', 'image2', 'image3', 'image4', 'image5'],
};

function fillProductImagesFromDrive() {
  const spreadsheet = SpreadsheetApp.openById(CONFIG.spreadsheetId);
  const sheet = spreadsheet.getSheets().find(item => item.getSheetId() === CONFIG.sheetGid);
  if (!sheet) {
    throw new Error(`Sheet with gid ${CONFIG.sheetGid} not found.`);
  }

  const data = sheet.getDataRange().getValues();
  if (!data.length) {
    throw new Error('Sheet is empty.');
  }

  const headers = data[0].map(value => String(value).trim());
  const headerIndex = Object.fromEntries(headers.map((header, index) => [header, index]));
  const requiredHeaders = ['source_path', 'images_json', 'drive_folder_id', 'drive_folder_link', ...CONFIG.imageColumns];
  const missingHeaders = requiredHeaders.filter(header => headerIndex[header] === undefined);
  if (missingHeaders.length) {
    throw new Error(`Missing required columns: ${missingHeaders.join(', ')}`);
  }

  const rootFolder = DriveApp.getFolderById(CONFIG.driveRootFolderId);
  const rootName = rootFolder.getName().trim();
  const driveIndex = buildDriveIndex_(rootFolder, rootName);

  let updatedRows = 0;
  let updatedImages = 0;
  const unresolved = new Set();

  for (let rowIndex = 1; rowIndex < data.length; rowIndex += 1) {
    const row = data[rowIndex];
    let rowChanged = false;

    CONFIG.imageColumns.forEach(column => {
      const cellIndex = headerIndex[column];
      const raw = String(row[cellIndex] || '').trim();
      const next = replaceImageValue_(raw, driveIndex.fileMap, unresolved);
      if (next !== raw) {
        row[cellIndex] = next;
        updatedImages += 1;
        rowChanged = true;
      }
    });

    const imagesJsonIndex = headerIndex.images_json;
    const rawImagesJson = String(row[imagesJsonIndex] || '').trim();
    const nextImagesJson = replaceImagesJson_(rawImagesJson, driveIndex.fileMap, unresolved);
    if (nextImagesJson !== rawImagesJson) {
      row[imagesJsonIndex] = nextImagesJson;
      rowChanged = true;
    }

    const sourcePathIndex = headerIndex.source_path;
    const sourcePath = normalizePath_(String(row[sourcePathIndex] || ''));
    if (sourcePath) {
      const folderKey = sourcePath.startsWith(rootName) ? sourcePath : `${rootName}/${sourcePath}`;
      const folderId = driveIndex.folderMap[folderKey];
      if (folderId) {
        row[headerIndex.drive_folder_id] = folderId;
        row[headerIndex.drive_folder_link] = buildFolderLink_(folderId);
        rowChanged = true;
      }
    }

    if (rowChanged) {
      updatedRows += 1;
    }
  }

  sheet.getRange(1, 1, data.length, headers.length).setValues(data);

  Logger.log(`Rows updated: ${updatedRows}`);
  Logger.log(`Image fields updated: ${updatedImages}`);
  Logger.log(`Indexed files: ${Object.keys(driveIndex.fileMap).length}`);
  Logger.log(`Indexed folders: ${Object.keys(driveIndex.folderMap).length}`);
  if (unresolved.size) {
    Logger.log('Unresolved local paths:');
    Array.from(unresolved).slice(0, 100).forEach(path => Logger.log(path));
  }
}

function buildDriveIndex_(rootFolder, rootName) {
  const fileMap = {};
  const folderMap = {};

  function walk(folder, relPrefix) {
    const normalizedFolder = normalizePath_(relPrefix);
    if (normalizedFolder) {
      folderMap[normalizedFolder] = folder.getId();
    }

    const files = folder.getFiles();
    while (files.hasNext()) {
      const file = files.next();
      const relativePath = normalizePath_(`${relPrefix}/${file.getName()}`);
      fileMap[relativePath] = file.getId();
    }

    const folders = folder.getFolders();
    while (folders.hasNext()) {
      const child = folders.next();
      const nextPrefix = normalizePath_(`${relPrefix}/${child.getName()}`);
      walk(child, nextPrefix);
    }
  }

  walk(rootFolder, rootName);
  return {fileMap, folderMap};
}

function replaceImageValue_(value, fileMap, unresolved) {
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  const path = normalizePath_(value);
  const fileId = fileMap[path];
  if (!fileId) {
    unresolved.add(path);
    return value;
  }
  return buildUcLink_(fileId);
}

function replaceImagesJson_(value, fileMap, unresolved) {
  if (!value) return '';
  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch (error) {
    return value;
  }
  if (!Array.isArray(parsed)) return value;
  const next = parsed.map(item => replaceImageValue_(String(item || ''), fileMap, unresolved));
  return JSON.stringify(next);
}

function normalizePath_(value) {
  return String(value || '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '');
}

function buildUcLink_(fileId) {
  return `https://drive.google.com/uc?export=view&id=${fileId}`;
}

function buildFolderLink_(folderId) {
  return `https://drive.google.com/drive/folders/${folderId}?usp=drive_link`;
}
