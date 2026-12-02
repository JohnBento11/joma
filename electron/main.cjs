const { app, BrowserWindow, shell, Menu } = require('electron');

const JOMA_URL = process.env.JOMA_DESKTOP_URL || 'https://joma-seven.vercel.app';
const ALLOWED_ORIGIN = new URL(JOMA_URL).origin;

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 900,
    minHeight: 620,
    show: false,
    backgroundColor: '#09090b',
    title: 'JOMA',
    autoHideMenuBar: true,
    webPreferences: {
      preload: require('node:path').join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  win.once('ready-to-show', () => win.show());

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    try {
      if (new URL(url).origin !== ALLOWED_ORIGIN) {
        event.preventDefault();
        shell.openExternal(url);
      }
    } catch {
      event.preventDefault();
    }
  });

  win.loadURL(JOMA_URL);
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.joma.desktop');
  Menu.setApplicationMenu(null);
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
