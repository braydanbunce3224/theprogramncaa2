const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  listSaves: () => ipcRenderer.invoke('saves:list'),
  readSave: (id) => ipcRenderer.invoke('saves:read', id),
  writeSave: (id, content) => ipcRenderer.invoke('saves:write', id, content),
  deleteSave: (id) => ipcRenderer.invoke('saves:delete', id),
  autosave: (careerId, content) => ipcRenderer.invoke('saves:autosave', careerId, content),
  steamAvailable: () => ipcRenderer.invoke('steam:isAvailable'),
  unlockAchievement: (id) => ipcRenderer.invoke('steam:unlock', id),
  getSteamAppId: () => ipcRenderer.invoke('steam:getAppId'),
  toggleFullscreen: () => ipcRenderer.invoke('desktop:toggleFullscreen'),
  setMusicVolume: (v) => ipcRenderer.invoke('desktop:setMusicVolume', v),
  setSoundVolume: (v) => ipcRenderer.invoke('desktop:setSoundVolume', v),
  appendLog: (line) => ipcRenderer.invoke('log:append', line),
  readLog: () => ipcRenderer.invoke('log:read'),
});
