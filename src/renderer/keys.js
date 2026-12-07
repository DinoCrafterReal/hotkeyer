// Tastenkombinationen: aus einem keydown-Event einen Electron-Accelerator machen und als Tastenkappen anzeigen.
// Läuft im Fenster (window.HotkeyerKeys) und in Node (für den Selbsttest).
(function (root) {
  const NAMED = {
    Space: 'Space', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Delete',
    ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right',
    Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown',
    Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';',
    Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Backquote: '`',
  };
  const MODIFIER_CODES = /^(Shift|Control|Alt|Meta|OS)(Left|Right)?$/;

  function physicalKey(code) {
    if (/^Key[A-Z]$/.test(code)) return code.slice(3);
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    if (/^F([1-9]|1[0-9]|2[0-4])$/.test(code)) return code;
    if (/^Numpad[0-9]$/.test(code)) return 'num' + code.slice(6);
    return NAMED[code] || null;
  }

  /** { accelerator, keys } oder null, solange keine gültige Kombination gedrückt ist. */
  function fromEvent(e, platform) {
    if (MODIFIER_CODES.test(e.code)) return null;
    const physical = physicalKey(e.code);
    if (!physical) return null;
    const typed = /^[a-z0-9]$/i.test(e.key) ? e.key.toUpperCase() : null;
    // macOS ordnet Accelerator-Buchstaben der Taste nach US-Lage zu, Windows und Linux nach dem eingestellten Layout (z. B. QWERTZ)
    const key = platform === 'darwin' ? physical : (typed || physical);
    const mods = [];
    if (e.ctrlKey) mods.push('Control');
    if (e.altKey) mods.push('Alt');
    if (e.shiftKey) mods.push('Shift');
    if (e.metaKey) mods.push(platform === 'darwin' ? 'Command' : 'Super');
    // Ohne Sondertaste würde normales Tippen abgefangen, nur F-Tasten dürfen allein stehen
    if (!mods.length && !/^F\d+$/.test(key)) return null;
    return { accelerator: [...mods, key].join('+'), keys: caps(mods, typed || physical, platform) };
  }

  function caps(mods, key, platform) {
    const names = platform === 'darwin'
      ? { Control: '⌃', Alt: '⌥', Shift: '⇧', Command: '⌘' }
      : { Control: 'Strg', Alt: 'Alt', Shift: 'Shift', Super: platform === 'win32' ? 'Win' : 'Super' };
    const special = { Up: '↑', Down: '↓', Left: '←', Right: '→', Enter: '↩', Backspace: '⌫', Tab: '⇥' };
    return [...mods.map(m => names[m] || m), special[key] || key];
  }

  const api = { fromEvent, physicalKey };
  root.HotkeyerKeys = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
