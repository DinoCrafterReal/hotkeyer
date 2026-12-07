const { app, BrowserWindow, Tray, Menu, globalShortcut, ipcMain, nativeTheme, nativeImage, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const lib = require('./lib');

const platform = process.platform;
const mac = platform === 'darwin';

if (!app.requestSingleInstanceLock()) app.quit();

// ---------- Speicher ----------

const storeFile = path.join(app.getPath('userData'), 'hotkeyer.json');
let data = { shortcuts: [], appearance: 'system' };
try { data = { ...data, ...JSON.parse(fs.readFileSync(storeFile, 'utf8')) }; } catch { /* erster Start */ }

function save() {
  // Erst in eine Hilfsdatei schreiben, damit ein Absturz die Einstellungen nicht halb überschreibt
  fs.mkdirSync(path.dirname(storeFile), { recursive: true });
  fs.writeFileSync(storeFile + '.tmp', JSON.stringify(data, null, 2));
  fs.renameSync(storeFile + '.tmp', storeFile);
}

// ---------- Installierte Apps ----------

const home = os.homedir();

function listDir(dir) {
  try { return fs.readdirSync(dir).map(n => path.join(dir, n)); } catch { return []; }
}

function walk(dir, depth = 0) {
  return listDir(dir).flatMap(p => {
    try { return fs.statSync(p).isDirectory() && depth < 3 ? walk(p, depth + 1) : [p]; } catch { return []; }
  });
}

function macApps() {
  return ['/Applications', '/Applications/Utilities', '/System/Applications', '/System/Applications/Utilities',
    path.join(home, 'Applications')]
    .flatMap(listDir)
    .filter(p => p.endsWith('.app'))
    .map(p => ({ id: p, name: path.basename(p, '.app'), match: p, iconFile: p }));
}

function winApps() {
  const roots = [path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft\\Windows\\Start Menu\\Programs'),
    path.join(process.env.APPDATA || '', 'Microsoft\\Windows\\Start Menu\\Programs')];
  return roots.flatMap(r => walk(r))
    .filter(p => p.toLowerCase().endsWith('.lnk') && !/uninstall|deinstall/i.test(path.basename(p)))
    .flatMap(p => {
      try {
        const target = shell.readShortcutLink(p).target;
        return target && target.toLowerCase().endsWith('.exe')
          ? [{ id: p, name: path.basename(p, '.lnk'), match: target.toLowerCase(), iconFile: target }] : [];
      } catch { return []; }
    });
}

function linuxIcon(name) {
  if (!name) return null;
  if (path.isAbsolute(name)) return fs.existsSync(name) ? name : null;
  const bases = [path.join(home, '.local/share/icons'), '/usr/share/icons', '/var/lib/flatpak/exports/share/icons',
    path.join(home, '.local/share/flatpak/exports/share/icons')];
  for (const base of bases) {
    for (const size of ['256x256', '128x128', '96x96', '64x64', '48x48', 'scalable']) {
      for (const ext of ['.png', '.svg']) {
        const p = path.join(base, 'hicolor', size, 'apps', name + ext);
        if (fs.existsSync(p)) return p;
      }
    }
  }
  for (const ext of ['.png', '.svg']) {
    const p = path.join('/usr/share/pixmaps', name + ext);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function linuxApps() {
  return ['/usr/share/applications', '/usr/local/share/applications', path.join(home, '.local/share/applications'),
    '/var/lib/flatpak/exports/share/applications', path.join(home, '.local/share/flatpak/exports/share/applications'),
    '/var/lib/snapd/desktop/applications']
    .flatMap(listDir)
    .filter(p => p.endsWith('.desktop'))
    .flatMap(p => {
      let e;
      try { e = lib.parseDesktop(fs.readFileSync(p, 'utf8')); } catch { return []; }
      if (e.Type !== 'Application' || !e.Exec || e.NoDisplay === 'true' || e.Hidden === 'true') return [];
      return [{ id: p, name: e['Name[de]'] || e.Name || path.basename(p, '.desktop'), match: lib.desktopMatch(e, p),
        iconPath: linuxIcon(e.Icon) }];
    });
}

async function iconUrl(a) {
  try {
    if (a.iconPath) {
      const type = a.iconPath.endsWith('.svg') ? 'image/svg+xml' : 'image/png';
      return `data:${type};base64,${fs.readFileSync(a.iconPath).toString('base64')}`;
    }
    if (mac) {
      const thumb = await nativeImage.createThumbnailFromPath(a.iconFile, { width: 128, height: 128 }).catch(() => null);
      if (thumb && !thumb.isEmpty()) return thumb.toDataURL();
    }
    return (await app.getFileIcon(a.iconFile, { size: 'large' })).toDataURL();
  } catch { return null; }
}

let appsPromise = null;
function installedApps() {
  appsPromise ??= (async () => {
    const raw = mac ? macApps() : platform === 'win32' ? winApps() : linuxApps();
    const seen = new Set();
    const list = raw.filter(a => !seen.has(a.name.toLowerCase()) && seen.add(a.name.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name, 'de', { sensitivity: 'base' }));
    return Promise.all(list.map(async a => ({ id: a.id, name: a.name, match: a.match, icon: await iconUrl(a) })));
  })();
  return appsPromise;
}

// ---------- Aktionen ----------

function launch(cmd, args, opts = {}) {
  const p = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: true, ...opts });
  p.on('error', err => console.error('Hotkeyer:', cmd, err.message));
  p.unref();
}

function openApp(target) {
  if (!target?.id) return;
  if (platform === 'linux') {
    try {
      const e = lib.parseDesktop(fs.readFileSync(target.id, 'utf8'));
      launch('/bin/sh', ['-c', lib.desktopCommand(e.Exec)]);
    } catch (err) { console.error('Hotkeyer:', err.message); }
    return;
  }
  shell.openPath(target.id).then(err => err && console.error('Hotkeyer:', err));
}

function run(s) {
  if (s.action === 'open') return openApp(s.target || s.scope); // ohne eigene Ziel-App öffnet er seine App
  if (s.action === 'command') return s.command?.trim() && launch(s.command, [], { shell: true });
  const players = ['Spotify', 'Music'].filter(a => fs.existsSync(`/Applications/${a}.app`) || fs.existsSync(`/System/Applications/${a}.app`));
  const m = lib.mediaCommand(platform, s.action, players);
  if (m) launch(m.cmd, m.args);
}

// ---------- Kurzbefehle ----------

let front = '';       // App im Vordergrund, wie der Watcher sie meldet
let suspended = false; // während der Aufnahme sind alle Kurzbefehle aus
let failed = [];

function applyShortcuts() {
  globalShortcut.unregisterAll();
  failed = [];
  if (!suspended) {
    // App-spezifische zuerst, damit sie in ihrer App Vorrang vor einem gleichen allgemeinen Kurzbefehl haben
    const ordered = [...data.shortcuts].sort((a, b) => Boolean(b.scope) - Boolean(a.scope));
    for (const s of ordered) {
      if (!s.accelerator) continue;
      if (s.scope && !lib.matches(s.scope.match, front, platform)) continue;
      let ok = false;
      try { ok = globalShortcut.register(s.accelerator, () => run(s)); } catch { /* ungültige Kombination */ }
      if (!ok) failed.push(s.id);
    }
  }
  win?.webContents.send('failed', failed);
}

function watchFront() {
  const w = lib.frontWatcher(platform);
  const p = spawn(w.cmd, w.args, { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
  // shortcut: ohne Watcher (z. B. Wayland oder ohne xprop) bleiben App-spezifische Kurzbefehle aus, allgemeine gehen weiter
  p.on('error', err => console.error('Hotkeyer: Vordergrund-App unbekannt:', err.message));
  let buf = '';
  p.stdout.on('data', chunk => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line !== front) {
        front = line;
        if (data.shortcuts.some(s => s.scope)) applyShortcuts();
      }
    }
  });
  app.on('will-quit', () => p.kill());
}

// ---------- Fenster und Menüleiste ----------

let win = null;
let tray = null;
let quitting = false;

function showWindow() {
  if (mac) app.dock?.show();
  if (!win) createWindow();
  win.show();
  win.focus();
}

function createWindow() {
  win = new BrowserWindow({
    width: 760, height: 540, minWidth: 640, minHeight: 380,
    title: 'Hotkeyer',
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#161618' : '#f6f6f7',
    icon: mac ? undefined : path.join(__dirname, `../assets/icon-${platform}.png`), // je System ein eigenes Icon
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  if (!mac) win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'renderer/index.html'));
  // X schliesst nur das Fenster, die App bleibt in der Menüleiste bzw. im Infobereich
  win.on('close', e => {
    if (quitting) return;
    e.preventDefault();
    win.hide();
    if (mac) app.dock?.hide();
  });
  win.on('blur', () => win.webContents.send('blur'));
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, mac ? '../assets/trayTemplate.png' : `../assets/tray-${platform}.png`));
  if (mac) icon.setTemplateImage(true);
  tray = new Tray(icon);
  tray.setToolTip('Hotkeyer');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Hotkeyer öffnen', click: showWindow },
    { type: 'separator' },
    { label: 'Hotkeyer beenden', click: () => app.quit() },
  ]));
  if (platform === 'win32') tray.on('click', showWindow);
}

function createMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    mac ? { role: 'appMenu' } : { label: 'Hotkeyer', submenu: [{ role: 'quit', label: 'Beenden', accelerator: 'Ctrl+Q' }] },
    { role: 'editMenu' },
  ]));
}

// ---------- Verbindung zum Fenster ----------

ipcMain.handle('state', () => ({ shortcuts: data.shortcuts, appearance: data.appearance, platform, failed }));
ipcMain.handle('apps', () => installedApps());
ipcMain.handle('save', (_e, shortcuts) => {
  if (!Array.isArray(shortcuts)) return failed;
  data.shortcuts = shortcuts;
  save();
  applyShortcuts();
  return failed;
});
ipcMain.handle('suspend', () => { suspended = true; applyShortcuts(); });
ipcMain.handle('resume', () => { suspended = false; applyShortcuts(); });
ipcMain.handle('appearance', (_e, value) => {
  if (!['system', 'light', 'dark'].includes(value)) return;
  data.appearance = value;
  nativeTheme.themeSource = value;
  save();
});

// ---------- Start ----------

app.on('second-instance', showWindow);
app.on('activate', showWindow);
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => { /* im Hintergrund weiterlaufen */ });

app.whenReady().then(() => {
  nativeTheme.themeSource = data.appearance;
  createMenu();
  createTray();
  createWindow();
  watchFront();
  applyShortcuts();
});
