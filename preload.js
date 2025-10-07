import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('provas', {
  getLinks: () => ipcRenderer.invoke('get-config'),
  startExam: (url) => ipcRenderer.invoke('start-exam', url),
  onSubmitted: (cb) => {
    const listener = () => cb()
    ipcRenderer.removeAllListeners('exam-submitted')
    ipcRenderer.on('exam-submitted', listener)
  },
  onAllowExitChanged: (cb) => {
    const listener = (_event, allowExit) => cb(allowExit)
    ipcRenderer.removeAllListeners('allow-exit:changed')
    ipcRenderer.on('allow-exit:changed', listener)
  },
  requestClose: () => ipcRenderer.invoke('request-close'),
  adminClose: (password) => ipcRenderer.invoke('admin-close', password)
})
