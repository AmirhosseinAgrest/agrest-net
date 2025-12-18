// preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('agrest', {
  minimize: () => ipcRenderer.send('window-minimize'),
  maximize: () => ipcRenderer.send('window-maximize'),
  close: () => ipcRenderer.send('window-close'),

  resolve: (domain) => ipcRenderer.invoke('agrest-resolve', domain),
  fetch: (params) => ipcRenderer.invoke('agrest-fetch', params),
  search: (query) => ipcRenderer.invoke('agrest-search', query),
  getDomains: () => ipcRenderer.invoke('agrest-domains'),
  checkDomain: (domain) => ipcRenderer.invoke('agrest-check-domain', domain),
  register: (data) => ipcRenderer.invoke('agrest-register', data),
  
  checkServices: () => ipcRenderer.invoke('check-services'),
  
  on: (channel, callback) => {
    const validChannels = [
      'new-tab', 'close-tab', 'go-home', 'go-back', 
      'go-forward', 'reload-page', 'show-settings', 'show-about'
    ];
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (event, ...args) => callback(...args));
    }
  },
  
  removeListener: (channel, callback) => {
    ipcRenderer.removeListener(channel, callback);
  }
});

contextBridge.exposeInMainWorld('platform', {
  isMac: process.platform === 'darwin',
  isWindows: process.platform === 'win32',
  isLinux: process.platform === 'linux'
});