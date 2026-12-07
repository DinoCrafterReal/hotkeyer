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

Die Dateien findest du unter **Releases** rechts auf dieser Seite.

| System | Datei | Installation |
|---|---|---|
| macOS 12 oder neuer | `Hotkeyer-…-mac-universal.dmg` | Öffnen und Hotkeyer in den Ordner „Programme“ ziehen |
| Windows 10 und 11 | `Hotkeyer-…-win-x64.exe` | Installer starten und den Schritten folgen |
| Ubuntu, Debian, Linux Mint, Pop!_OS | `Hotkeyer-…-linux-amd64.deb` | Doppelklicken, das Software-Center installiert es |
| Fedora, openSUSE | `Hotkeyer-…-linux-x86_64.rpm` | Doppelklicken, das Software-Center installiert es |
| Arch, Manjaro, EndeavourOS | `Hotkeyer-…-linux-x64.pacman` | `sudo pacman -U Hotkeyer-…-linux-x64.pacman` |
| Jede andere Distribution | `Hotkeyer-…-linux-x86_64.AppImage` | Rechtsklick › Eigenschaften › „Als Programm ausführen“, dann doppelklicken |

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

Du brauchst [Node.js](https://nodejs.org) 22.

```bash
npm install
npm test
npm start
```

Installationsdateien entstehen mit `npm run dist:mac`, `npm run dist:win` oder `npm run dist:linux`, jeweils auf dem passenden System.

Einfacher geht es über GitHub: Unter **Actions › Build › Run workflow** baut GitHub Hotkeyer auf allen drei Systemen und legt einen **Release-Entwurf** an. Er wird erst sichtbar, wenn du ihn veröffentlichst. Die Versionsnummer kommt aus `package.json`.
