const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');

const isDev = process.env.NODE_ENV === 'development';
const SAVE_DIR = path.join(app.getPath('userData'), 'saves');

async function ensureSaveDir() {
  await fs.mkdir(SAVE_DIR, { recursive: true });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    win.loadURL('http://localhost:8080');
    win.webContents.openDevTools();
  } else {
    // Load the built web assets. Adjust path as needed after build.
    win.loadFile(path.join(__dirname, '../native/www/index.html'));
  }
}

app.whenReady().then(async () => {
  await ensureSaveDir();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// File-based save API
ipcMain.handle('saves:list', async () => {
  await ensureSaveDir();
  const files = await fs.readdir(SAVE_DIR);
  const metas = [];
  for (const f of files) {
    if (!f.endsWith('.json')) continue;
    try {
      const stat = await fs.stat(path.join(SAVE_DIR, f));
      const id = f.replace(/\.json$/, '');
      metas.push({
        id,
        name: id.startsWith('auto-') ? 'Autosave' : id,
        updatedAt: stat.mtimeMs,
        teamId: '',
        season: 0,
        wins: 0,
        losses: 0,
        coach: '',
        auto: id === 'auto' || id.startsWith('auto-'),
      });
    } catch {}
  }
  return metas.sort((a, b) => b.updatedAt - a.updatedAt);
});

ipcMain.handle('saves:read', async (_e, id) => {
  const file = path.join(SAVE_DIR, `${id}.json`);
  try {
    return await fs.readFile(file, 'utf8');
  } catch {
    return null;
  }
});

ipcMain.handle('saves:write', async (_e, id, content) => {
  await ensureSaveDir();
  const file = path.join(SAVE_DIR, `${id}.json`);
  const tmp = file + '.tmp';
  await fs.writeFile(tmp, content, 'utf8');
  await fs.rename(tmp, file); // atomic
  return true;
});

ipcMain.handle('saves:delete', async (_e, id) => {
  const file = path.join(SAVE_DIR, `${id}.json`);
  try {
    await fs.unlink(file);
    return true;
  } catch {
    return false;
  }
});

// Rolling autosaves: keep last 3 per career. Career identified by a careerId in the save.
ipcMain.handle('saves:autosave', async (_e, careerId, content) => {
  await ensureSaveDir();
  const prefix = `auto-${careerId}-`;
  const files = (await fs.readdir(SAVE_DIR)).filter(f => f.startsWith(prefix) && f.endsWith('.json'));
  // Sort by timestamp in name or mtime
  const withTime = await Promise.all(files.map(async f => {
    const stat = await fs.stat(path.join(SAVE_DIR, f));
    return { f, mtime: stat.mtimeMs };
  }));
  withTime.sort((a, b) => b.mtime - a.mtime);
  // Keep only 2, then add new as 3rd
  for (let i = 2; i < withTime.length; i++) {
    await fs.unlink(path.join(SAVE_DIR, withTime[i].f)).catch(() => {});
  }
  const newId = `${prefix}${Date.now()}`;
  const file = path.join(SAVE_DIR, `${newId}.json`);
  const tmp = file + '.tmp';
  await fs.writeFile(tmp, content, 'utf8');
  await fs.rename(tmp, file);
  return newId;
});

// ── Steamworks ──────────────────────────────────────────────────────────────
let steam = null;
let steamAppId = 480; // Spacewar for testing; override via config or env

try {
  const steamworks = require('steamworks.js');
  // Allow override: STEAM_APP_ID env or a simple config file later
  const id = process.env.STEAM_APP_ID ? Number(process.env.STEAM_APP_ID) : steamAppId;
  steam = steamworks.init(id);
  console.log('Steamworks initialized, App ID:', id);
  try {
    steamworks.electronEnableSteamOverlay();
  } catch (e) {
    console.warn('Steam overlay enable failed (non-fatal):', e.message);
  }
} catch (e) {
  console.warn('Steamworks not available (game continues offline):', e.message);
  steam = null;
}

ipcMain.handle('steam:unlock', async (_e, id) => {
  if (!steam) return false;
  try {
    steam.achievement.activate(id);
    return true;
  } catch (e) {
    console.error('achievement unlock failed', id, e);
    return false;
  }
});

ipcMain.handle('steam:isAvailable', () => !!steam);
ipcMain.handle('steam:getAppId', () => steamAppId);

// Desktop window controls
let mainWindow = null;
function getWin() {
  return BrowserWindow.getAllWindows()[0] || null;
}

ipcMain.handle('desktop:toggleFullscreen', () => {
  const w = getWin();
  if (!w) return false;
  w.setFullScreen(!w.isFullScreen());
  return w.isFullScreen();
});

ipcMain.handle('desktop:setMusicVolume', (_e, v) => {
  // Placeholder: real music bus can be wired later
  return true;
});

ipcMain.handle('desktop:setSoundVolume', (_e, v) => {
  // Forward to renderer audio if needed; currently handled in renderer
  return true;
});

const LOG_PATH = path.join(app.getPath('userData'), 'dribble.log');
ipcMain.handle('log:append', async (_e, line) => {
  try {
    await fs.appendFile(LOG_PATH, line, 'utf8');
    return true;
  } catch { return false; }
});
ipcMain.handle('log:read', async () => {
  try {
    const raw = await fs.readFile(LOG_PATH, 'utf8');
    return raw.slice(-8000);
  } catch { return ""; }
});
