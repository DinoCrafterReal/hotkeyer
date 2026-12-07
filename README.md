<p align="center">
  <img src="docs/icons.png" alt="Hotkeyer-Icons für macOS, Windows und Linux" width="640">
</p>

<h1 align="center">Hotkeyer</h1>

<p align="center">Eigene Tastenkombinationen für deine Apps und deine Musik, auf macOS, Windows und Linux</p>

---

Mit Hotkeyer legst du fest, was eine Tastenkombination tut. Zum Beispiel:

- **⌘4** oder **Strg+Alt+4** öffnet Spotify
- **⌘J** springt in Spotify zum vorherigen Titel, aber nur, solange Spotify vorne ist
- **F8** führt einen eigenen Befehl aus

Jeder Kurzbefehl gilt entweder **überall** oder nur **in einer bestimmten App**. Hotkeyer läuft unauffällig im Hintergrund: Das Schliessen des Fensters lässt die App in der Menüleiste (Mac) bzw. im Infobereich (Windows, Linux) weiterlaufen. Ganz beendet wird sie mit ⌘Q bzw. Strg+Q.

<p align="center">
  <img src="docs/screenshot-hell.png" alt="Hotkeyer in hell" width="49%">
  <img src="docs/screenshot-dunkel.png" alt="Hotkeyer in dunkel" width="49%">
</p>

## Herunterladen

Klick auf die Datei für dein System, der Download startet sofort. Es ist immer die neueste Version. Ältere Versionen und Hinweise zu jeder Version findest du unter [**Releases**](https://github.com/DinoCrafterReal/hotkeyer/releases).

| System | Datei | Installation |
|---|---|---|
| macOS 12 oder neuer (Intel und Apple Silicon) | [Hotkeyer-mac-universal.dmg](https://github.com/DinoCrafterReal/hotkeyer/releases/latest/download/Hotkeyer-mac-universal.dmg) | Öffnen und Hotkeyer in den Ordner „Programme“ ziehen |
| Windows 10 und 11 | [Hotkeyer-win-x64.exe](https://github.com/DinoCrafterReal/hotkeyer/releases/latest/download/Hotkeyer-win-x64.exe) | Installer starten und den Schritten folgen |
| Ubuntu, Debian, Linux Mint, Pop!_OS | [Hotkeyer-linux-amd64.deb](https://github.com/DinoCrafterReal/hotkeyer/releases/latest/download/Hotkeyer-linux-amd64.deb) | Doppelklicken, das Software-Center installiert es |
| Fedora, openSUSE | [Hotkeyer-linux-x86_64.rpm](https://github.com/DinoCrafterReal/hotkeyer/releases/latest/download/Hotkeyer-linux-x86_64.rpm) | Doppelklicken, das Software-Center installiert es |
| Arch, Manjaro, EndeavourOS | [Hotkeyer-linux-x64.pacman](https://github.com/DinoCrafterReal/hotkeyer/releases/latest/download/Hotkeyer-linux-x64.pacman) | `sudo pacman -U Hotkeyer-linux-x64.pacman` |
| Jede andere Distribution | [Hotkeyer-linux-x86_64.AppImage](https://github.com/DinoCrafterReal/hotkeyer/releases/latest/download/Hotkeyer-linux-x86_64.AppImage) | Rechtsklick › Eigenschaften › „Als Programm ausführen“, dann doppelklicken |

### Beim ersten Start

Hotkeyer ist noch nicht bei Apple oder Microsoft signiert. Darum fragt das System beim ersten Mal nach:

- **macOS:** Hotkeyer öffnen, Meldung schliessen, dann unter *Systemeinstellungen › Datenschutz & Sicherheit* ganz unten auf **„Dennoch öffnen“** klicken.
- **Windows:** Bei „Der Computer wurde durch Windows geschützt“ auf **Weitere Informationen › Trotzdem ausführen** klicken.

## Was Hotkeyer kann

| Aktion | macOS | Windows | Linux |
|---|---|---|---|
| App öffnen | ✓ | ✓ | ✓ |
| Wiedergabe / Pause, nächster und vorheriger Titel | Spotify und Musik | wie die Medientasten | mit `playerctl` |
| Eigenen Befehl ausführen | ✓ | ✓ | ✓ |
| Kurzbefehl nur in einer bestimmten App | ✓ | ✓ | unter X11 |
| Hell, dunkel oder wie das System | ✓ | ✓ | ✓ |

**Hinweise zu Linux:** Unter Wayland, dem Standard bei aktuellem Ubuntu und Fedora, funktionieren Kurzbefehle für eine bestimmte App nicht, und auch allgemeine Kurzbefehle können unzuverlässig sein. Unter GNOME erscheint das Symbol oben nur mit der Erweiterung *AppIndicator*. Das .deb-Paket bringt `playerctl` und `xprop` automatisch mit, bei den anderen Paketen installierst du sie bei Bedarf über die Paketverwaltung.

## Selbst bauen

### 1. Das brauchst du

- [Node.js](https://nodejs.org) **22** (bringt `npm` mit). Prüfen mit `node -v`.
- [Git](https://git-scm.com). Auf dem Mac ist es nach `xcode-select --install` dabei.

### 2. Code holen

```bash
git clone https://github.com/DinoCrafterReal/hotkeyer.git
cd hotkeyer
```

### 3. Starten

```bash
npm install   # lädt Electron und die Bau-Werkzeuge, nur beim ersten Mal nötig
npm test      # kurzer Selbsttest
npm start     # startet Hotkeyer direkt aus dem Code
```

### 4. Installationsdatei bauen

Jedes System baut nur seine eigenen Dateien:

| Auf | Befehl | Ergebnis im Ordner `dist/` |
|---|---|---|
| macOS | `npm run dist:mac` | `Hotkeyer-mac-universal.dmg` |
| Windows | `npm run dist:win` | `Hotkeyer-win-x64.exe` |
| Linux | `npm run dist:linux` | `.deb`, `.rpm`, `.pacman` und `.AppImage` |

Für `.rpm` und `.pacman` brauchst du unter Ubuntu/Debian vorher `sudo apt install rpm libarchive-tools`.

### Alle Systeme auf einmal über GitHub

1. Versionsnummer in `package.json` erhöhen, z. B. auf `0.4.0`, und pushen.
2. Auf GitHub unter **Actions › Build › Run workflow** klicken. GitHub baut Hotkeyer auf Mac, Windows und Linux.
3. Unter **Releases** liegt danach ein **Entwurf** mit allen Dateien. Er wird erst sichtbar, wenn du auf **Publish release** klickst. Ab dann zeigen die Download-Links oben auf diese Version.

## Mitwirkende

- [DinoCrafterReal](https://github.com/DinoCrafterReal): Idee und Entwicklung
- [Claude](https://github.com/claude) (Anthropic): Mitarbeit an Code, README und Build-Workflow

## Lizenz

[MIT](LICENSE): Du darfst Hotkeyer frei nutzen, verändern und weitergeben, solange der Lizenzhinweis erhalten bleibt.
