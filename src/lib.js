// Reine Hilfsfunktionen ohne Electron, damit sie sich in test/selftest.js prüfen lassen.
const path = require('path');

/** Liest eine Linux-.desktop-Datei (nur den Abschnitt [Desktop Entry]). */
function parseDesktop(text) {
  const out = {};
  let inEntry = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('[')) { inEntry = line === '[Desktop Entry]'; continue; }
    if (!inEntry || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i > 0) {
      const key = line.slice(0, i).trim();
      if (!(key in out)) out[key] = line.slice(i + 1).trim(); // erste Zeile gewinnt, übersetzte Namen (Name[de]) bleiben getrennt
    }
  }
  return out;
}

/** Exec-Zeile ohne Platzhalter wie %U, %f. */
function desktopCommand(exec) {
  return exec.replace(/%[a-zA-Z]/g, '').replace(/%%/g, '%').trim();
}

/** Namen, unter denen ein Fenster dieser App auftauchen kann (Fensterklasse unter X11). */
function desktopMatch(entry, file) {
  const names = new Set();
  if (entry.StartupWMClass) names.add(entry.StartupWMClass);
  const tokens = desktopCommand(entry.Exec || '').split(/\s+/).filter(t => t && !t.includes('='));
  const bin = tokens[0] && path.basename(tokens[0]);
  if (bin && !['flatpak', 'env', 'sh', 'bash', 'snap'].includes(bin)) names.add(bin);
  const id = path.basename(file, '.desktop');
  names.add(id);
  names.add(id.split('.').pop()); // com.spotify.Client -> client, org.gnome.Nautilus -> nautilus
  if (entry.Name) names.add(entry.Name);
  return [...names].map(n => n.toLowerCase()).join('|');
}

/** Ist die App im Vordergrund (front, wie der Watcher sie meldet) die App des Kurzbefehls? */
function matches(match, front, platform) {
  if (!match || !front) return false;
  if (platform === 'linux') {
    const wanted = match.split('|');
    return front.split(',').map(s => s.trim()).some(c => c && wanted.includes(c));
  }
  if (platform === 'win32') return match.toLowerCase() === front.toLowerCase();
  return match === front;
}

/** Programm, das den Pfad bzw. die Fensterklasse der App im Vordergrund meldet, eine Zeile pro Wechsel. */
function frontWatcher(platform) {
  if (platform === 'darwin') {
    return { cmd: '/bin/sh', args: ['-c', `last=""
while :; do
  p=$(lsappinfo info -only bundlepath "$(lsappinfo front)" 2>/dev/null | sed -n 's/.*="\\(.*\\)"/\\1/p')
  [ "$p" != "$last" ] && echo "$p" && last="$p"
  sleep 0.4
done`] };
  }
  if (platform === 'win32') {
    const ps = `Add-Type @"
using System; using System.Runtime.InteropServices;
public static class HkW {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
}
"@
$last = ''
while ($true) {
  $procId = 0
  [void][HkW]::GetWindowThreadProcessId([HkW]::GetForegroundWindow(), [ref]$procId)
  $p = ''
  try { $p = (Get-Process -Id $procId -ErrorAction Stop).Path } catch {}
  if ($p -ne $last) { [Console]::Out.WriteLine($p); [Console]::Out.Flush(); $last = $p }
  Start-Sleep -Milliseconds 400
}`;
    return { cmd: 'powershell.exe', args: ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')] };
  }
  // Linux: nur X11, unter Wayland gibt es keine allgemeine Abfrage des aktiven Fensters
  return { cmd: '/bin/sh', args: ['-c', `last=""
while :; do
  id=$(xprop -root _NET_ACTIVE_WINDOW 2>/dev/null | sed -n 's/.*# \\(0x[0-9a-fA-F]*\\).*/\\1/p')
  c=""
  [ -n "$id" ] && [ "$id" != "0x0" ] && c=$(xprop -id "$id" WM_CLASS 2>/dev/null | sed -n 's/.*= //p' | tr -d '"' | tr 'A-Z' 'a-z')
  [ "$c" != "$last" ] && echo "$c" && last="$c"
  sleep 0.4
done`] };
}

const MEDIA = {
  playpause: { mac: 'playpause', win: 179, linux: 'play-pause' },
  next: { mac: 'next track', win: 176, linux: 'next' },
  previous: { mac: 'previous track', win: 177, linux: 'previous' },
};

/** Befehl für eine Medien-Aktion. macApps: welche Player installiert sind, z. B. ['Spotify', 'Music']. */
function mediaCommand(platform, action, macApps = ['Music']) {
  const m = MEDIA[action];
  if (!m) return null;
  if (platform === 'darwin') {
    if (!macApps.length) return null;
    // Nur installierte Apps ansprechen, sonst fragt macOS „Wo ist Spotify?“
    const lines = macApps.map((a, i) =>
      `${i ? 'else if' : 'if'} application "${a}" is running then\n  tell application "${a}" to ${m.mac}`);
    return { cmd: 'osascript', args: ['-e', lines.join('\n') + '\nend if'] };
  }
  if (platform === 'win32') {
    return { cmd: 'powershell.exe', args: ['-NoProfile', '-NonInteractive', '-Command',
      `(New-Object -ComObject WScript.Shell).SendKeys([char]${m.win})`] };
  }
  return { cmd: 'playerctl', args: [m.linux] };
}

module.exports = { parseDesktop, desktopCommand, desktopMatch, matches, frontWatcher, mediaCommand };
