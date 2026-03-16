const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // App info
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  
  // Dialogs
  showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),
  showOpenDialog: (options) => ipcRenderer.invoke('show-open-dialog', options),
  showMessageBox: (options) => ipcRenderer.invoke('show-message-box', options),
  showErrorBox: (title, content) => ipcRenderer.send('show-error-box', title, content),
  
  // Window controls
  minimizeWindow: () => ipcRenderer.send('minimize-window'),
  maximizeWindow: () => ipcRenderer.send('maximize-window'),
  closeWindow: () => ipcRenderer.send('close-window'),
  
  // Platform info
  platform: process.platform,
  
  // Environment
  isElectron: true,
});

// Expose a safe API for the renderer to communicate with main process
contextBridge.exposeInMainWorld('electron', {
  // Check if running in Electron
  isElectron: true,
  
  // Platform information
  platform: process.platform,
  
  // App version
  getVersion: () => ipcRenderer.invoke('get-app-version'),
});
