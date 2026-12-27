const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kwInstaller', {
  getDefaults: () => ipcRenderer.invoke('kw:get-defaults'),
  pickFolder: (currentPath) => ipcRenderer.invoke('kw:pick-folder', currentPath),
  openExternal: (url) => ipcRenderer.invoke('kw:open-external', url),
  closeWindow: () => ipcRenderer.invoke('kw:close-window'),
});
