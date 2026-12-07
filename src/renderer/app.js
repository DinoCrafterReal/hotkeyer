const api = window.hotkeyer;
const $ = id => document.getElementById(id);

const ICON = {
  trash: '<svg viewBox="0 0 24 24"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24"><path d="m7 15 5 5 5-5M7 9l5-5 5 5"/></svg>',
  globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 3a14 14 0 0 0 0 18 14 14 0 0 0 0-18M3 12h18"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01"/></svg>',
};

const ACTIONS = [
  ['open', 'App öffnen'],
  ['playpause', 'Wiedergabe / Pause'],
  ['next', 'Nächster Titel'],
  ['previous', 'Vorheriger Titel'],
  ['command', 'Befehl ausführen'],
];

const HINTS = {
  darwin: 'Wiedergabe, nächster und vorheriger Titel steuern Spotify oder Musik',
  win32: 'Wiedergabe, nächster und vorheriger Titel wirken wie die Medientasten der Tastatur',
  linux: 'Wiedergabe und Titelwechsel brauchen playerctl, Kurzbefehle für eine bestimmte App funktionieren unter X11',
};

let shortcuts = [];
let failed = new Set();
let platform = 'darwin';
let apps = null;
let recording = null; // id des Kurzbefehls, der gerade aufgenommen wird
let saveTimer = null;

function el(tag, props = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('aria-')) n.setAttribute(k, v); else n[k] = v;
  }
  for (const c of [].concat(children)) n.append(c);
  return n;
}

function persist(now = true) {
  clearTimeout(saveTimer);
  const go = async () => { failed = new Set(await api.save(shortcuts)); renderWarnings(); };
  if (now) go(); else saveTimer = setTimeout(go, 400); // beim Tippen nicht jede Taste speichern
}

// ---------- Darstellung ----------

function renderAppearance(value) {
  for (const b of document.querySelectorAll('[data-appearance]')) {
    b.setAttribute('aria-checked', String(b.dataset.appearance === value));
  }
}

for (const b of document.querySelectorAll('[data-appearance]')) {
  b.addEventListener('click', () => {
    renderAppearance(b.dataset.appearance);
    api.setAppearance(b.dataset.appearance);
  });
}

// ---------- Liste ----------

function appButton(ref, placeholder, onPick, allowAnywhere) {
  const b = el('button', { className: 'app-btn' + (ref ? '' : ' unset') });
  if (ref) {
    const icon = apps?.find(a => a.id === ref.id)?.icon;
    if (icon) b.append(el('img', { src: icon, alt: '' }));
    b.append(el('span', { className: 'name', textContent: ref.name }));
  } else {
    if (allowAnywhere) b.insertAdjacentHTML('beforeend', ICON.globe);
    b.append(el('span', { className: 'name', textContent: placeholder }));
  }
  b.insertAdjacentHTML('beforeend', ICON.chev);
  b.addEventListener('click', () => openPicker(ref, onPick, allowAnywhere));
  return b;
}

function recorder(s) {
  const b = el('button', { className: 'rec' + (recording === s.id ? ' recording' : ''), title: 'Klicken und Tastenkombination drücken, Esc bricht ab' });
  if (recording === s.id) b.textContent = 'Tasten drücken …';
  else if (!s.accelerator) b.textContent = 'Tasten aufnehmen';
  else b.append(el('span', { className: 'caps' }, s.keys.map(k => el('kbd', { className: 'cap', textContent: k }))));
  b.addEventListener('click', () => (recording === s.id ? stopRecording() : startRecording(s.id)));
  return b;
}

function row(s) {
  const update = patch => { Object.assign(s, patch); persist(); render(); };

  const action = el('select', { 'aria-label': 'Aktion' },
    ACTIONS.map(([value, label]) => el('option', { value, textContent: label, selected: s.action === value })));
  action.addEventListener('change', () => update({ action: action.value }));

  const second = el('div', { className: 'line second' }, [action]);
  if (s.action === 'open') {
    // Ohne eigene Ziel-App öffnet ein App-spezifischer Kurzbefehl seine App
    second.append(appButton(s.target || s.scope, 'App wählen', a => update({ target: a }), false));
  } else if (s.action === 'command') {
    const cmd = el('input', { className: 'cmd', value: s.command || '', spellcheck: false,
      placeholder: platform === 'win32' ? 'z. B. start notepad' : platform === 'darwin' ? 'z. B. open -a Notes' : 'z. B. gnome-calculator' });
    cmd.addEventListener('input', () => { s.command = cmd.value; persist(false); });
    second.append(cmd);
  }

  const del = el('button', { className: 'icon-btn', title: 'Kurzbefehl löschen', 'aria-label': 'Kurzbefehl löschen' });
  del.innerHTML = ICON.trash;
  del.addEventListener('click', () => { shortcuts = shortcuts.filter(x => x !== s); persist(); render(); });

  const warn = el('span', { className: 'warn', hidden: !failed.has(s.id),
    title: 'Diese Kombination ist schon vom System oder einer anderen App belegt' });
  warn.dataset.warn = s.id;
  warn.innerHTML = ICON.warn;

  return el('div', { className: 'row' }, [
    recorder(s),
    el('div', { className: 'line' }, [
      el('span', { className: 'muted', textContent: 'gilt' }),
      appButton(s.scope, 'Überall', a => update({ scope: a }), true),
    ]),
    el('div', { className: 'side' }, [warn, del]),
    el('span'),
    second,
  ]);
}

function render() {
  const list = $('list');
  list.replaceChildren();
  $('empty').hidden = shortcuts.length > 0;
  list.hidden = shortcuts.length === 0;
  if (shortcuts.length) list.append(el('div', { className: 'rows' }, shortcuts.map(row)));
}

function renderWarnings() {
  for (const w of document.querySelectorAll('[data-warn]')) w.hidden = !failed.has(w.dataset.warn);
}

function add() {
  shortcuts.push({ id: crypto.randomUUID(), accelerator: null, keys: [], scope: null, action: 'open', target: null, command: '' });
  persist();
  render();
}
$('add').addEventListener('click', add);
$('add-empty').addEventListener('click', add);

// ---------- Aufnahme ----------

async function startRecording(id) {
  recording = id;
  await api.suspend(); // sonst fängt ein bestehender Kurzbefehl die Tasten ab
  render();
}

function stopRecording() {
  if (!recording) return;
  recording = null;
  api.resume();
  render();
}

window.addEventListener('keydown', e => {
  if (!recording) return;
  e.preventDefault();
  e.stopPropagation();
  if (e.key === 'Escape') return stopRecording();
  const combo = HotkeyerKeys.fromEvent(e, platform);
  if (!combo) return; // nur Sondertasten oder keine Sondertaste: weiter warten
  const s = shortcuts.find(x => x.id === recording);
  Object.assign(s, combo);
  recording = null;
  api.resume(); // vor dem Speichern, damit die neue Kombination gleich registriert wird
  persist();
  render();
}, true);

api.onBlur(stopRecording);

// ---------- App-Auswahl ----------

let pick = null;

function renderGrid() {
  const q = $('search').value.trim().toLowerCase();
  const list = (apps || []).filter(a => a.name.toLowerCase().includes(q));
  $('grid-empty').hidden = list.length > 0 || !apps;
  $('grid').replaceChildren(...list.map(a => {
    const t = el('button', { className: 'tile' + (pick.current?.id === a.id ? ' selected' : ''), title: a.name });
    t.append(a.icon ? el('img', { src: a.icon, alt: '' }) : el('span', { className: 'blank' }), el('span', { textContent: a.name }));
    t.addEventListener('click', () => choose(a));
    return t;
  }));
  return list;
}

async function openPicker(current, onPick, allowAnywhere) {
  pick = { current, onPick };
  $('anywhere').hidden = !allowAnywhere;
  $('search').value = '';
  $('picker').hidden = false;
  $('search').focus();
  if (!apps) {
    $('grid').replaceChildren(el('p', { className: 'grid-empty', textContent: 'Apps werden geladen …' }));
    apps = await api.apps();
  }
  renderGrid();
}

function choose(a) {
  const done = pick.onPick;
  closePicker();
  done(a ? { id: a.id, name: a.name, match: a.match } : null);
}

function closePicker() {
  $('picker').hidden = true;
  pick = null;
}

$('search').addEventListener('input', renderGrid);
$('search').addEventListener('keydown', e => {
  if (e.key === 'Enter') { const first = renderGrid()[0]; if (first) choose(first); }
});
$('anywhere').addEventListener('click', () => choose(null));
$('close-picker').addEventListener('click', closePicker);
$('picker').addEventListener('click', e => { if (e.target === $('picker')) closePicker(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape' && pick) closePicker(); });

// ---------- Start ----------

api.onFailed(ids => { failed = new Set(ids); renderWarnings(); });

api.state().then(async state => {
  ({ shortcuts, platform } = state);
  failed = new Set(state.failed);
  renderAppearance(state.appearance);
  $('hint').textContent = HINTS[platform] || '';
  render();
  apps = await api.apps(); // Symbole nachladen
  render();
});
