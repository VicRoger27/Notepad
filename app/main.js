const { app, BrowserWindow, ipcMain, dialog, Menu, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs').promises;

app.name = 'Cross Notepad';
app.setName('Cross Notepad');
if (process.platform === 'win32') {
  app.setAppUserModelId('com.vopple.crossnotepad');
}

let windows = new Set();

function createNotepadWindow(options = {}) {
  const iconPath = process.platform === 'win32'
    ? path.join(__dirname, 'src', 'icons', 'icon.ico')
    : path.join(__dirname, 'src', 'icons', 'icon.png');

  const win = new BrowserWindow({
    width: 1050,
    height: 720,
    minWidth: 500,
    minHeight: 400,
    title: 'Cross Notepad',
    icon: iconPath,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1e1e24' : '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true
    }
  });

  windows.add(win);
  win.on('closed', () => {
    windows.delete(win);
  });

  win.loadFile(path.join(__dirname, 'src', 'index.html'));

  // Handle CLI argument file opening on first window
  const args = process.argv.slice(app.isPackaged ? 1 : 2);
  const filePathArg = args.find(arg => !arg.startsWith('--') && !arg.startsWith('-'));

  win.webContents.once('did-finish-load', async () => {
    if (filePathArg && windows.size === 1) {
      try {
        const resolvedPath = path.resolve(filePathArg);
        const stats = await fs.stat(resolvedPath);
        if (stats.isFile()) {
          const content = await readTextFileUniversal(resolvedPath);
          win.webContents.send('file:opened-from-cli', {
            path: resolvedPath,
            name: path.basename(resolvedPath),
            content: content
          });
        }
      } catch (err) {
        console.error('Failed to open file from argument:', err);
      }
    }
  });

  return win;
}

function buildMenu() {
  const menuTemplate = [
    {
      label: '&File',
      submenu: [
        {
          label: '&New File',
          accelerator: 'CmdOrCtrl+N',
          click: (m, win) => win && win.webContents.send('menu:new')
        },
        {
          label: '&Open...',
          accelerator: 'CmdOrCtrl+O',
          click: (m, win) => win && win.webContents.send('menu:open')
        },
        { type: 'separator' },
        {
          label: '&Save',
          accelerator: 'CmdOrCtrl+S',
          click: (m, win) => win && win.webContents.send('menu:save')
        },
        {
          label: 'Save &As...',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: (m, win) => win && win.webContents.send('menu:save-as')
        },
        { type: 'separator' },
        {
          label: 'Close Tab',
          accelerator: 'CmdOrCtrl+W',
          click: (m, win) => win && win.webContents.send('menu:close-tab')
        },
        { type: 'separator' },
        {
          label: 'E&xit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Alt+F4',
          click: () => app.quit()
        }
      ]
    },
    {
      label: '&Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
        { type: 'separator' },
        {
          label: '&Find',
          accelerator: 'CmdOrCtrl+F',
          click: (m, win) => win && win.webContents.send('menu:find')
        },
        {
          label: 'Find and &Replace',
          accelerator: 'CmdOrCtrl+H',
          click: (m, win) => win && win.webContents.send('menu:replace')
        },
        { type: 'separator' },
        {
          label: 'Insert Date/Time',
          accelerator: 'F5',
          click: (m, win) => win && win.webContents.send('menu:insert-datetime')
        }
      ]
    },
    {
      label: '&View',
      submenu: [
        {
          label: 'Toggle &Markdown Preview',
          accelerator: 'CmdOrCtrl+P',
          click: (m, win) => win && win.webContents.send('menu:toggle-preview')
        },
        {
          label: 'Toggle &Word Wrap',
          accelerator: 'Alt+Z',
          click: (m, win) => win && win.webContents.send('menu:toggle-wrap')
        },
        {
          label: 'Toggle &Line Numbers',
          accelerator: 'Alt+L',
          click: (m, win) => win && win.webContents.send('menu:toggle-linenumbers')
        }
      ]
    },
    {
      label: 'F&ormat',
      submenu: [
        {
          label: '&Bold',
          accelerator: 'CmdOrCtrl+B',
          click: (m, win) => win && win.webContents.send('format:bold')
        },
        {
          label: '&Italic',
          accelerator: 'CmdOrCtrl+I',
          click: (m, win) => win && win.webContents.send('format:italic')
        },
        {
          label: '&Inline Code',
          accelerator: 'CmdOrCtrl+K',
          click: (m, win) => win && win.webContents.send('format:code')
        },
        { type: 'separator' },
        {
          label: 'Heading 1 (#)',
          accelerator: 'CmdOrCtrl+1',
          click: (m, win) => win && win.webContents.send('format:h1')
        },
        {
          label: 'Heading 2 (##)',
          accelerator: 'CmdOrCtrl+2',
          click: (m, win) => win && win.webContents.send('format:h2')
        },
        {
          label: 'Heading 3 (###)',
          accelerator: 'CmdOrCtrl+3',
          click: (m, win) => win && win.webContents.send('format:h3')
        },
        { type: 'separator' },
        {
          label: 'Bulleted List',
          accelerator: 'CmdOrCtrl+U',
          click: (m, win) => win && win.webContents.send('format:ul')
        },
        {
          label: 'Task Checkbox',
          accelerator: 'CmdOrCtrl+T',
          click: (m, win) => win && win.webContents.send('format:task')
        }
      ]
    },
    {
      label: '&Help',
      submenu: [
        {
          label: 'Keyboard Shortcuts',
          accelerator: 'F1',
          click: (m, win) => win && win.webContents.send('menu:shortcuts')
        },
        {
          label: 'About Cross Notepad',
          click: (m, win) => win && win.webContents.send('menu:about')
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(menuTemplate);
  Menu.setApplicationMenu(menu);
}

// -------------------------------------------------------------
// Universal Text File Decoder (UTF-8, UTF-16, with/without BOM)
// -------------------------------------------------------------
async function readTextFileUniversal(filePath) {
  const buffer = await fs.readFile(filePath);
  
  if (buffer.length === 0) {
    return '';
  }

  // 1. UTF-8 BOM: EF BB BF
  if (buffer.length >= 3 && buffer[0] === 0xEF && buffer[1] === 0xBB && buffer[2] === 0xBF) {
    return buffer.slice(3).toString('utf8');
  }
  // 2. UTF-16 LE BOM: FF FE
  if (buffer.length >= 2 && buffer[0] === 0xFF && buffer[1] === 0xFE) {
    return buffer.slice(2).toString('utf16le');
  }
  // 3. UTF-16 BE BOM: FE FF
  if (buffer.length >= 2 && buffer[0] === 0xFE && buffer[1] === 0xFF) {
    const swapped = Buffer.alloc(buffer.length - 2);
    for (let i = 2; i < buffer.length - 1; i += 2) {
      swapped[i - 2] = buffer[i + 1];
      swapped[i - 1] = buffer[i];
    }
    return swapped.toString('utf16le');
  }

  // 4. Universal standard UTF-8
  try {
    const decoder = new TextDecoder('utf-8', { fatal: false });
    return decoder.decode(buffer);
  } catch (e) {
    return buffer.toString('utf8');
  }
}

// -------------------------------------------------------------
// IPC Communication Handlers
// -------------------------------------------------------------

ipcMain.handle('file:open-dialog', async (event, options) => {
  const focusedWin = BrowserWindow.getFocusedWindow();
  const res = await dialog.showOpenDialog(focusedWin, {
    title: 'Open File',
    properties: ['openFile'],
    filters: [
      { name: 'All Text & Code Files (*.txt, *.md, *.vie, *.fl, *.log, *.json, *.yaml, *.rtf)', extensions: ['txt', 'md', 'markdown', 'vie', 'fl', 'log', 'ini', 'cfg', 'conf', 'json', 'yaml', 'yml', 'xml', 'csv', 'tsv', 'rtf', 'bat', 'sh', 'py', 'js', 'html', 'css'] },
      { name: 'Vie Markup Files (*.vie)', extensions: ['vie'] },
      { name: 'FL Files (*.fl)', extensions: ['fl'] },
      { name: 'Text Files (*.txt)', extensions: ['txt'] },
      { name: 'Markdown Files (*.md)', extensions: ['md', 'markdown'] },
      { name: 'Rich Text Format (*.rtf)', extensions: ['rtf'] },
      { name: 'All Files (*.*)', extensions: ['*'] }
    ]
  });

  if (res.canceled || res.filePaths.length === 0) {
    return null;
  }

  const filePath = res.filePaths[0];
  try {
    const content = await readTextFileUniversal(filePath);
    return {
      path: filePath,
      name: path.basename(filePath),
      content: content
    };
  } catch (err) {
    throw new Error(`Failed to read file: ${err.message}`);
  }
});

ipcMain.handle('file:save-dialog', async (event, { defaultName, defaultPath, extension }) => {
  const focusedWin = BrowserWindow.getFocusedWindow();
  const ext = (extension || 'txt').toLowerCase();
  
  let filters = [
    { name: 'All Files (*.*)', extensions: ['*'] },
    { name: 'Vie Markup Files (*.vie)', extensions: ['vie'] },
    { name: 'FL Files (*.fl)', extensions: ['fl'] },
    { name: 'Text Files (*.txt)', extensions: ['txt'] },
    { name: 'Markdown Files (*.md)', extensions: ['md'] },
    { name: 'Rich Text Format (*.rtf)', extensions: ['rtf'] }
  ];

  if (ext === 'vie') {
    filters = [
      { name: 'Vie Markup Files (*.vie)', extensions: ['vie'] },
      { name: 'Markdown Files (*.md)', extensions: ['md'] },
      { name: 'Text Files (*.txt)', extensions: ['txt'] },
      { name: 'FL Files (*.fl)', extensions: ['fl'] },
      { name: 'Rich Text Format (*.rtf)', extensions: ['rtf'] },
      { name: 'All Files (*.*)', extensions: ['*'] }
    ];
  } else if (ext === 'fl') {
    filters = [
      { name: 'FL Files (*.fl)', extensions: ['fl'] },
      { name: 'Vie Markup Files (*.vie)', extensions: ['vie'] },
      { name: 'Text Files (*.txt)', extensions: ['txt'] },
      { name: 'Markdown Files (*.md)', extensions: ['md'] },
      { name: 'Rich Text Format (*.rtf)', extensions: ['rtf'] },
      { name: 'All Files (*.*)', extensions: ['*'] }
    ];
  } else if (ext === 'rtf') {
    filters = [
      { name: 'Rich Text Format (*.rtf)', extensions: ['rtf'] },
      { name: 'Vie Markup Files (*.vie)', extensions: ['vie'] },
      { name: 'Text Files (*.txt)', extensions: ['txt'] },
      { name: 'Markdown Files (*.md)', extensions: ['md'] },
      { name: 'FL Files (*.fl)', extensions: ['fl'] },
      { name: 'All Files (*.*)', extensions: ['*'] }
    ];
  } else if (ext === 'md') {
    filters = [
      { name: 'Markdown Files (*.md)', extensions: ['md'] },
      { name: 'Vie Markup Files (*.vie)', extensions: ['vie'] },
      { name: 'Text Files (*.txt)', extensions: ['txt'] },
      { name: 'FL Files (*.fl)', extensions: ['fl'] },
      { name: 'Rich Text Format (*.rtf)', extensions: ['rtf'] },
      { name: 'All Files (*.*)', extensions: ['*'] }
    ];
  }

  const res = await dialog.showSaveDialog(focusedWin, {
    title: 'Save File',
    defaultPath: defaultPath || defaultName || `untitled.${ext}`,
    filters: filters
  });

  if (res.canceled || !res.filePath) {
    return null;
  }

  return res.filePath;
});

ipcMain.handle('file:write', async (event, { filePath, content }) => {
  try {
    await fs.writeFile(filePath, content, 'utf8');
    return { success: true, name: path.basename(filePath), path: filePath };
  } catch (err) {
    throw new Error(`Failed to save file: ${err.message}`);
  }
});

ipcMain.handle('file:read', async (event, filePath) => {
  try {
    const content = await readTextFileUniversal(filePath);
    return {
      path: filePath,
      name: path.basename(filePath),
      content: content
    };
  } catch (err) {
    throw new Error(`Failed to read file: ${err.message}`);
  }
});

ipcMain.handle('dialog:confirm-close', async (event, filename) => {
  const focusedWin = BrowserWindow.getFocusedWindow();
  const res = await dialog.showMessageBox(focusedWin, {
    type: 'question',
    buttons: ['Save', "Don't Save", 'Cancel'],
    defaultId: 0,
    cancelId: 2,
    title: 'Unsaved Changes',
    message: `Do you want to save changes to ${filename}?`,
    detail: "Your changes will be lost if you don't save them."
  });

  return ['save', 'dont-save', 'cancel'][res.response];
});

ipcMain.handle('app:get-platform', () => {
  return process.platform;
});

function getSessionFilePath() {
  try {
    const userData = app.getPath('userData');
    return path.join(userData, 'session_state.json');
  } catch (e) {
    return path.join(__dirname, '..', 'config', 'session_state.json');
  }
}

ipcMain.handle('session:save', async (event, sessionData) => {
  try {
    const filePath = getSessionFilePath();
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(sessionData, null, 2), 'utf8');
    return { success: true };
  } catch (err) {
    console.warn('[Electron] Could not save session_state.json:', err.message);
    return { success: false, error: err.message };
  }
});

ipcMain.handle('session:load', async () => {
  try {
    const filePath = getSessionFilePath();
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    try {
      const fallbackPath = path.join(__dirname, '..', 'config', 'session_state.json');
      const raw = await fs.readFile(fallbackPath, 'utf8');
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }
});

ipcMain.handle('session:clear', async () => {
  try {
    const filePath = getSessionFilePath();
    await fs.unlink(filePath);
  } catch (e) {}
  return true;
});

app.whenReady().then(() => {
  buildMenu();
  createNotepadWindow();

  app.on('activate', () => {
    if (windows.size === 0) createNotepadWindow();
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
