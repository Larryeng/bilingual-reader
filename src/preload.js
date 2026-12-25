'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const texts = new Map(); let onPdf = null;
ipcRenderer.on('text', (_, m) => texts.get(m.id)?.(m.text));
ipcRenderer.on('open-pdf', (_, m) => onPdf?.(m));
const call = (n, a) => ipcRenderer.invoke(n, a);
contextBridge.exposeInMainWorld('bridge', {
  view: () => call('view'), pick: a => call('pick', a), key: a => call('key', a), open: u => call('open', u), save: a => call('save', a), stop: id => call('stop', id),
  run: async (a, onText) => { texts.set(a.id, onText); try { return await call('run', a); } finally { texts.delete(a.id); } },
  onPdf: f => { onPdf = f; call('ready'); },
});
