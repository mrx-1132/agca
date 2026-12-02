const { contextBridge, ipcRenderer } = require('electron');

// Expose safe desktop APIs to renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  isDesktop: true,
  platform: process.platform,
  printReceipt: (options) => ipcRenderer.invoke('print-receipt', options),
  toggleFullScreen: () => ipcRenderer.invoke('toggle-fullscreen'),
});
