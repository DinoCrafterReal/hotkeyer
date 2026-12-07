const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hotkeyer', {
  state: () => ipcRenderer.invoke('state'),
  apps: () => ipcRenderer.invoke('apps'),
  save: shortcuts => ipcRenderer.invoke('save', shortcuts),
  suspend: () => ipcRenderer.invoke('suspend'),
  resume: () => ipcRenderer.invoke('resume'),
  setAppearance: value => ipcRenderer.invoke('appearance', value),
  onFailed: cb => ipcRenderer.on('failed', (_e, ids) => cb(ids)),
  onBlur: cb => ipcRenderer.on('blur', () => cb()),
});
