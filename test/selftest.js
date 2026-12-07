// Selbsttest der Logik ohne Fenster: npm test
const assert = require('assert');
const lib = require('../src/lib');
const keys = require('../src/renderer/keys');

const ev = (code, key, mods = {}) => ({ code, key, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...mods });

// Tastenkombinationen
assert.deepStrictEqual(keys.fromEvent(ev('KeyJ', 'j', { metaKey: true, shiftKey: true }), 'darwin'),
  { accelerator: 'Shift+Command+J', keys: ['⇧', '⌘', 'J'] });
assert.deepStrictEqual(keys.fromEvent(ev('Digit4', '4', { ctrlKey: true }), 'win32'),
  { accelerator: 'Control+4', keys: ['Strg', '4'] });
// QWERTZ: physische Y-Taste trägt Z. Windows/Linux registrieren nach Layout, macOS nach Position
assert.strictEqual(keys.fromEvent(ev('KeyY', 'z', { ctrlKey: true }), 'linux').accelerator, 'Control+Z');
assert.strictEqual(keys.fromEvent(ev('KeyY', 'z', { metaKey: true }), 'darwin').accelerator, 'Command+Y');
assert.deepStrictEqual(keys.fromEvent(ev('KeyY', 'z', { metaKey: true }), 'darwin').keys, ['⌘', 'Z']);
// ⌥ verändert e.key auf dem Mac, die Position zählt trotzdem
assert.strictEqual(keys.fromEvent(ev('KeyJ', '∆', { altKey: true }), 'darwin').accelerator, 'Alt+J');
assert.strictEqual(keys.fromEvent(ev('KeyA', 'a'), 'win32'), null, 'ohne Sondertaste nicht erlaubt');
assert.strictEqual(keys.fromEvent(ev('ShiftLeft', 'Shift', { shiftKey: true }), 'win32'), null, 'nur Sondertaste');
assert.strictEqual(keys.fromEvent(ev('F5', 'F5'), 'linux').accelerator, 'F5');
assert.strictEqual(keys.fromEvent(ev('ArrowLeft', 'ArrowLeft', { metaKey: true }), 'win32').accelerator, 'Super+Left');

// Linux-.desktop
const spotify = lib.parseDesktop(`[Desktop Entry]
Type=Application
Name=Spotify
Name[de]=Spotify
Exec=spotify %U
StartupWMClass=spotify
Icon=spotify-client

[Desktop Action Pause]
Name=Pause
Exec=dbus-send --print-reply`);
assert.strictEqual(spotify.Exec, 'spotify %U', 'Aktionen dürfen Exec nicht überschreiben');
assert.strictEqual(lib.desktopCommand(spotify.Exec), 'spotify');
const flatpak = lib.parseDesktop('[Desktop Entry]\nType=Application\nName=Spotify\nExec=/usr/bin/flatpak run --branch=stable com.spotify.Client @@u %U @@');
const m = lib.desktopMatch(flatpak, '/var/lib/flatpak/exports/share/applications/com.spotify.Client.desktop');
assert.ok(!m.split('|').includes('flatpak'), m);
assert.ok(lib.matches(m, 'spotify, spotify', 'linux'), 'Fensterklasse spotify passt zu Flatpak-Spotify');
assert.ok(lib.matches(lib.desktopMatch(spotify, '/x/spotify.desktop'), 'spotify, Spotify'.toLowerCase(), 'linux'));
assert.ok(!lib.matches(m, 'firefox, firefox', 'linux'));
assert.ok(!lib.matches(m, '', 'linux'));

// Windows und macOS
assert.ok(lib.matches('c:\\program files\\app\\app.exe', 'C:\\Program Files\\App\\App.exe', 'win32'));
assert.ok(lib.matches('/Applications/Spotify.app', '/Applications/Spotify.app', 'darwin'));
assert.ok(!lib.matches('/Applications/Spotify.app', '/Applications/Safari.app', 'darwin'));

// Medien
assert.deepStrictEqual(lib.mediaCommand('linux', 'next'), { cmd: 'playerctl', args: ['next'] });
assert.ok(lib.mediaCommand('win32', 'previous').args.at(-1).includes('[char]177'));
const mac = lib.mediaCommand('darwin', 'previous', ['Spotify', 'Music']).args[1];
assert.ok(mac.includes('tell application "Spotify" to previous track') && mac.includes('else if application "Music"') && mac.endsWith('end if'), mac);
assert.strictEqual(lib.mediaCommand('darwin', 'next', []), null);
assert.strictEqual(lib.mediaCommand('linux', 'open'), null);

// Watcher-Skripte sind gültiges sh
const { execFileSync } = require('child_process');
if (process.platform !== 'win32') for (const p of ['darwin', 'linux']) execFileSync('sh', ['-n', '-c', lib.frontWatcher(p).args[1]]);

console.log('Selbsttest ok');
