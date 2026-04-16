import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  sendMessage: (config: unknown, messages: unknown) => ipcRenderer.invoke('llm:send', config, messages),
  getSessions: () => ipcRenderer.invoke('db:getSessions'),
  createSession: (title: string) => ipcRenderer.invoke('db:createSession', title),
  deleteSession: (id: string) => ipcRenderer.invoke('db:deleteSession', id),
  updateSessionTitle: (id: string, title: string) => ipcRenderer.invoke('db:updateSessionTitle', id, title),
  getMessages: (sessionId: string) => ipcRenderer.invoke('db:getMessages', sessionId),
  addMessage: (sessionId: string, role: string, content: string) => ipcRenderer.invoke('db:addMessage', sessionId, role, content),
  getSettings: () => ipcRenderer.invoke('db:getSettings'),
  setSetting: (key: string, value: string) => ipcRenderer.invoke('db:setSetting', key, value),
  saveSnapshot: (sessionId: string, data: string) => ipcRenderer.invoke('files:saveSnapshot', sessionId, data),
  getSnapshots: (sessionId: string) => ipcRenderer.invoke('files:getSnapshots', sessionId),
  loadSnapshot: (filePath: string) => ipcRenderer.invoke('files:loadSnapshot', filePath),
  selectDirectory: () => ipcRenderer.invoke('files:selectDir'),
  exportFile: (data: string) => ipcRenderer.invoke('files:export', data),
  importFile: () => ipcRenderer.invoke('files:import'),
});
