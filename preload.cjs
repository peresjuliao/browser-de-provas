const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('provas', {
  getLinks: () => ipcRenderer.invoke('get-config'),
  startExam: (url) => ipcRenderer.invoke('start-exam', url),
  onSubmitted: (cb) => {
    const listener = () => cb()
    ipcRenderer.removeAllListeners('exam-submitted')
    ipcRenderer.on('exam-submitted', listener)
  },
  onStepChange: (cb) => {
    const listener = (_e, step) => cb(step)
    ipcRenderer.removeAllListeners('form:step')
    ipcRenderer.on('form:step', listener)
  },
  onRequestCount: (cb) => {
    const listener = (_e, count) => cb(count)
    ipcRenderer.removeAllListeners('request:count')
    ipcRenderer.on('request:count', listener)
  },
  onAllowExitChanged: (cb) => {
    const listener = (_event, allowExit) => cb(allowExit)
    ipcRenderer.removeAllListeners('allow-exit:changed')
    ipcRenderer.on('allow-exit:changed', listener)
  },
  requestClose: () => ipcRenderer.invoke('request-close'),
  resetProva: () => ipcRenderer.invoke('reset-prova')
})
