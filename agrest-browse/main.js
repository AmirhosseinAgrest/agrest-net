// main.js
const { app, BrowserWindow, ipcMain, session, Menu } = require('electron');
const path = require('path');
const axios = require('axios');

const CONFIG = {
  GATEWAY_URL: 'http://127.0.0.1:5381',
  DNS_URL: 'http://127.0.0.1:5380',
  DEFAULT_PAGE: 'home.agrest',
  PROTOCOL: 'agrest'
};

let mainWindow;


function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webviewTag: true,
      sandbox: true
    },
    icon: path.join(__dirname, 'public/icons/icon.png'),
    backgroundColor: '#1a1a2e'
  });

  const isDev = process.env.ELECTRON_START_URL;

  const startUrl = isDev
    ? process.env.ELECTRON_START_URL
    : `file://${path.join(__dirname, 'build/index.html')}`;

  mainWindow.loadURL(startUrl);


  if (process.env.ELECTRON_START_URL) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}


function createMenu() {
  const template = [
    {
      label: 'Agrest',
      submenu: [
        { label: 'About Agrest', click: () => sendToRenderer('show-about') },
        { type: 'separator' },
        { label: 'Settings', accelerator: 'CmdOrCtrl+,', click: () => sendToRenderer('show-settings') },
        { type: 'separator' },
        { label: 'Quit', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Cut', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: 'Copy', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: 'Paste', accelerator: 'CmdOrCtrl+V', role: 'paste' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => sendToRenderer('reload-page') },
        { type: 'separator' },
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+Plus', role: 'zoomIn' },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },
        { label: 'Actual Size', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'Fullscreen', accelerator: 'F11', role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Navigation',
      submenu: [
        { label: 'New Tab', accelerator: 'CmdOrCtrl+T', click: () => sendToRenderer('new-tab') },
        { label: 'Close Tab', accelerator: 'CmdOrCtrl+W', click: () => sendToRenderer('close-tab') },
        { type: 'separator' },
        { label: 'Home', accelerator: 'CmdOrCtrl+H', click: () => sendToRenderer('go-home') },
        { label: 'Back', accelerator: 'Alt+Left', click: () => sendToRenderer('go-back') },
        { label: 'Forward', accelerator: 'Alt+Right', click: () => sendToRenderer('go-forward') }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function sendToRenderer(channel, data = {}) {
  if (mainWindow) {
    mainWindow.webContents.send(channel, data);
  }
}

ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow?.maximize();
  }
});
ipcMain.on('window-close', () => mainWindow?.close());

ipcMain.handle('agrest-resolve', async (event, domain) => {
  try {
    const response = await axios.get(`${CONFIG.DNS_URL}/api/lookup/${domain}`, {
      timeout: 5000
    });
    return { success: true, data: response.data };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'DNS resolution failed'
    };
  }
});

ipcMain.handle('agrest-fetch', async (event, { domain, path = '/' }) => {
  try {
    const response = await axios.post(`${CONFIG.GATEWAY_URL}/api/page`, {
      version: '1.0',
      type: 'PAGE_REQUEST',
      domain: domain,
      path: path,
      method: 'GET',
      headers: {
        'User-Agent': 'Agrest Browser/1.0'
      },
      timestamp: Date.now()
    }, {
      timeout: 10000
    });
    return { success: true, data: response.data };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Failed to fetch page'
    };
  }
});

ipcMain.handle('check-services', async () => {
  const results = { dns: false, gateway: false };

  try {
    await axios.get(`${CONFIG.DNS_URL}/api/health`, { timeout: 2000 });
    results.dns = true;
  } catch (e) { }

  try {
    await axios.get(`${CONFIG.GATEWAY_URL}/api/health`, { timeout: 2000 });
    results.gateway = true;
  } catch (e) { }

  return results;
});

ipcMain.handle('agrest-search', async (event, query) => {
  try {
    const response = await axios.get(`${CONFIG.DNS_URL}/api/domains`, {
      timeout: 5000
    });

    if (response.data && response.data.domains) {
      const filtered = response.data.domains.filter(d =>
        d.domain.includes(query.toLowerCase()) ||
        d.title?.toLowerCase().includes(query.toLowerCase()) ||
        d.description?.toLowerCase().includes(query.toLowerCase())
      );
      return { success: true, results: filtered };
    }
    return { success: true, results: [] };
  } catch (error) {
    return { success: false, error: error.message, results: [] };
  }
});

ipcMain.handle('agrest-domains', async () => {
  try {
    const response = await axios.get(`${CONFIG.DNS_URL}/api/domains`, {
      timeout: 5000
    });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('agrest-register', async (event, domainData) => {
  try {
    const response = await axios.post(`${CONFIG.DNS_URL}/api/register`, domainData, {
      timeout: 10000
    });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('agrest-check-domain', async (event, domain) => {
  try {
    const response = await axios.get(`${CONFIG.DNS_URL}/api/check/${domain}`, {
      timeout: 5000
    });
    return { success: true, data: response.data };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

app.whenReady().then(() => {
  createWindow();
  createMenu();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('web-contents-created', (event, contents) => {
  contents.on('will-navigate', (event, navigationUrl) => {
    if (!navigationUrl.startsWith('agrest://') &&
      !navigationUrl.startsWith('file://') &&
      !navigationUrl.startsWith('http://localhost')) {
      event.preventDefault();
    }
  });
});