import { app, BrowserWindow, BrowserView, session, ipcMain, dialog } from 'electron'
import path from 'node:path'
import url from 'node:url'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'

// Função para obter caminho correto em produção
const __dirname = path.dirname(url.fileURLToPath(import.meta.url))
function getResourcePath(...paths) {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'app', ...paths)
  }
  return path.join(__dirname, ...paths)
}

console.log('[FIREBASE] 📦 Iniciando imports do Firebase SDK...')
try {
  var { initializeApp } = await import('firebase/app')
  console.log('[FIREBASE] ✅ firebase/app importado com sucesso')
} catch (error) {
  console.error('[FIREBASE] ❌ ERRO ao importar firebase/app:', error)
  console.error('[FIREBASE] Stack trace:', error.stack)
  throw error
}

try {
  var { getFirestore, doc, onSnapshot } = await import('firebase/firestore')
  console.log('[FIREBASE] ✅ firebase/firestore importado com sucesso')
} catch (error) {
  console.error('[FIREBASE] ❌ ERRO ao importar firebase/firestore:', error)
  console.error('[FIREBASE] Stack trace:', error.stack)
  throw error
}

// === Configuração básica ===
const IS_DEV = process.env.NODE_ENV === 'development' || process.argv.includes('--dev')
const HEADER_HEIGHT = 112 // px reserved for the fixed header in the renderer UI

// === CONFIGURAÇÃO FIREBASE ===
const firebaseConfig = {
  apiKey: "AIzaSyA3QOpfwHuVYTkPlp0-EnMZpKlO5e-3QJ0",
  authDomain: "painel-simulados.firebaseapp.com",
  projectId: "painel-simulados",
  storageBucket: "painel-simulados.firebasestorage.app",
  messagingSenderId: "381441542437",
  appId: "1:381441542437:web:eeb7a0cd3b7771e6f772cc",
  measurementId: "G-8JPZ9P5EH7"
}

// Inicializar Firebase
console.log('[FIREBASE] 🚀 Inicializando Firebase App com config:', {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain
})

let firebaseApp
let db
try {
  firebaseApp = initializeApp(firebaseConfig)
  console.log('[FIREBASE] ✅ Firebase App inicializado com sucesso')
  console.log('[FIREBASE] 📱 App name:', firebaseApp.name)
  console.log('[FIREBASE] 🔧 Options:', firebaseApp.options)
} catch (error) {
  console.error('[FIREBASE] ❌ ERRO ao inicializar Firebase App:', error)
  console.error('[FIREBASE] Stack trace:', error.stack)
  throw error
}

try {
  db = getFirestore(firebaseApp)
  console.log('[FIREBASE] ✅ Firestore inicializado com sucesso')
  console.log('[FIREBASE] 💾 Database type:', db.type)
} catch (error) {
  console.error('[FIREBASE] ❌ ERRO ao inicializar Firestore:', error)
  console.error('[FIREBASE] Stack trace:', error.stack)
  throw error
}

// === CONFIGURAÇÃO FIRESTORE (legacy URL para request-close) ===
const FIRESTORE_PROJECT_ID = 'painel-simulados'
const FIRESTORE_API_URL = `https://firestore.googleapis.com/v1/projects/${FIRESTORE_PROJECT_ID}/databases/(default)/documents/config/simulados`

let CONFIG = { links: [], allowExit: false }
let unsubscribeFirestore = null

// Função para carregar configuração do Firestore
async function loadConfig() {
  try {
    console.log('[CONFIG] 🌐 Buscando configuração do Firestore...')

    const response = await fetch(FIRESTORE_API_URL, {
      method: 'GET',
      headers: {
        'Cache-Control': 'no-cache',
        'Accept': 'application/json'
      },
      cache: 'no-store'
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const data = await response.json()

    // Processar formato Firestore REST API
    // Firestore retorna: { fields: { links: { arrayValue: { values: [{ stringValue: "url" }] } } } }
    if (!data.fields || !data.fields.links || !data.fields.links.arrayValue) {
      throw new Error('Documento Firestore vazio ou formato inválido')
    }

    const linksArray = data.fields.links.arrayValue.values || []
    const links = linksArray.map(item => item.stringValue)

    if (links.length === 0) {
      throw new Error('Nenhum simulado cadastrado no Firestore')
    }

    // Obter allowExit (campo booleano para controle remoto do botão Encerrar)
    const allowExit = data.fields.allowExit?.booleanValue || false

    CONFIG = { links, allowExit }

    console.log('[CONFIG] ✅ Configuração carregada do Firestore!')
    console.log(`[CONFIG] 📚 ${CONFIG.links.length} simulado(s) disponível(eis)`)
    console.log(`[CONFIG] 🚪 allowExit: ${allowExit}`)

  } catch (error) {
    console.error('[CONFIG] ❌ ERRO ao carregar do Firestore:', error.message)
    console.error('[CONFIG] 🔧 Verifique:')
    console.error('[CONFIG]    1. Firestore está habilitado')
    console.error('[CONFIG]    2. Documento config/simulados existe')
    console.error('[CONFIG]    3. Regras de segurança permitem leitura pública')

    // Se falhar, mostrar erro ao usuário
    CONFIG = {
      links: [],
      allowExit: false,
      error: `Não foi possível carregar os simulados do Firestore.\n\nDetalhes: ${error.message}`
    }
  }
}

// Domínios permitidos (mainFrame)
const ALLOWED_HOSTS = new Set([
  'forms.google.com',
  'firestore.googleapis.com', // Para buscar config do Firestore
  'docs.google.com',
  'accounts.google.com',
  'www.google.com'
])

function isAllowedMainNavigation(navigateUrl) {
  try {
    const u = new URL(navigateUrl)
    if (u.protocol === 'file:') {
      return true
    }
    return ALLOWED_HOSTS.has(u.hostname)
  } catch {
    return false
  }
}

let win /** @type {BrowserWindow | null} */ = null
let view /** @type {BrowserView | null} */ = null
let examSubmitted = false
let currentStep = 1 // Etapa atual do formulário (1: nome, 2: turma, 3+: questões)
let stepWatcherInterval = null // Intervalo do polling de etapas
let requestCount = 0 // Contador de requisições de rede
let formResponseCount = 0 // Contador de submissões formResponse

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    fullscreen: true,
    kiosk: true,               // tente manter o usuário no app
    alwaysOnTop: true,
    frame: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: getResourcePath('preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: true // Habilitar DevTools sempre (Ctrl+Shift+I ou F12)
    }
  })

  // Bloqueio de novas janelas/popups
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  // Desabilitar downloads
  session.defaultSession.on('will-download', (e) => {
    e.preventDefault()
  })

  // Interceptar navegação para whitelist (apenas mainFrame)
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    if (details.resourceType === 'mainFrame') {
      // Permitir devtools:// para debug
      if (details.url.startsWith('devtools://')) {
        return callback({})
      }
      const allowed = isAllowedMainNavigation(details.url)
      return callback({ cancel: !allowed })
    }
    callback({})
  })

  // Bloquear atalhos
  win.webContents.on('before-input-event', (event, input) => {
    // Ctrl+Shift+I ou F12: Abrir DevTools (para debug)
    if ((input.control && input.shift && input.key.toLowerCase() === 'i') || input.code === 'F12') {
      win.webContents.openDevTools()
      event.preventDefault()
      return
    }

    const blocked = (
      // Navegação
      (input.control || input.meta) && ['r', 't', 'n', 'l'].includes(input.key.toLowerCase()) ||
      // fullscreen toggle
      input.code === 'F11' ||
      // Encerramento
      (input.alt && input.key === 'F4') ||
      // Task switcher (parcial - não bloqueia 100%)
      (input.control && input.alt && input.key.toLowerCase() === 'tab') ||
      // Windows key combinations
      input.key === 'Meta'
    )
    if (blocked) event.preventDefault()
  })

  // Recuperar foco agressivamente se perder
  win.on('blur', () => {
    setTimeout(() => {
      if (win && !win.isDestroyed()) {
        win.focus()
        win.setAlwaysOnTop(true)
      }
    }, 100)
  })

  // Garantir que o BrowserView seja reposicionado ao redimensionar
  win.on('resize', () => {
    if (view && win) {
      const bounds = win.getContentBounds()
      view.setBounds({
        x: 0,
        y: HEADER_HEIGHT,
        width: bounds.width,
        height: bounds.height - HEADER_HEIGHT
      })
    }
  })

  // Carregar a shell inicial (lista de links)
  win.loadFile(getResourcePath('index.html'))

  // Abrir DevTools apenas em desenvolvimento
  if (IS_DEV) {
    win.webContents.openDevTools()
  }
}

app.whenReady().then(async () => {
  // Carregar configuração antes de criar a janela
  await loadConfig()

  createWindow()

  // Iniciar listener real-time do allowExit
  startAllowExitRealtime()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  // Parar listener ao fechar
  stopAllowExitRealtime()
  if (process.platform !== 'darwin') app.quit()
})

// === Detector de Etapas do Formulário ===
function startFormStepWatcher(webContents) {
  // Limpar intervalo anterior se existir
  if (stepWatcherInterval) {
    clearInterval(stepWatcherInterval)
  }

  console.log('[STEP-WATCHER] 🔍 Iniciando monitoramento de etapas do formulário')

  // Polling a cada 600ms para detectar a etapa atual (1-4)
  stepWatcherInterval = setInterval(async () => {
    try {
      const step = await webContents.executeJavaScript(`(() => {
        const qsa = (sel) => Array.from(document.querySelectorAll(sel || ''));
        const txtFrom = (sel) => qsa(sel).map(n => (n.textContent || '').trim()).join(' ');
        const has = (sel) => !!document.querySelector(sel);

        // Sinais textuais comuns em PT/EN
        const allText = (document.body?.innerText || '').replace(/\\s+/g, ' ').trim();

        // Etapa 1: campo "NOME DO ALUNO"
        const hasName = has('input[aria-label*="NOME DO ALUNO" i]') || has('input[aria-label*="NOME" i]');

        // Etapa 2: "IDENTIFIQUE A TURMA"
        const hasTurma = /IDENTIFIQUE A TURMA|TURMA/i.test(allText);

        // Etapa 3: questões da prova + botão Enviar
        const hasCards = has('.freebirdFormviewerViewNumberedItemWrapper');
        const hasQuestoesHeading = /QUEST(ÕES|OES|ÃO)/i.test(allText);
        const hasEnviarBtn = !!qsa('div[role="button"], button')
          .some(b => /ENVIAR/i.test(b.innerText || ''));

        // Etapa 4: Confirmação pós-envio (várias heurísticas)
        const hasConfirmClass = has('.freebirdFormviewerViewResponseConfirmationMessage');
        const hasConfirmText = /(Resposta (enviada|registrada)|Sua resposta foi registrada|Response recorded|Obrigado|Thanks)/i.test(allText);
        const hasOutraResp = !!qsa('a, button').some(el => /Enviar outra resposta/i.test(el.innerText || ''));
        const url = location.href;
        const looksLikePostSubmitUrl = /formResponse|submit|viewform\\?/.test(url) && !hasCards && !hasEnviarBtn;

        // Detectar etapa 4: qualquer confirmação + ausência de perguntas
        const isStep4 = (hasConfirmClass || hasConfirmText || hasOutraResp || looksLikePostSubmitUrl) && !hasCards;

        if (isStep4) return 4;
        if ((hasCards || hasQuestoesHeading) && hasEnviarBtn) return 3;
        if (hasTurma) return 2;
        if (hasName) return 1;

        // Fallback conservador
        return 1;
      })();`, true)

      // Se a etapa mudou, notificar a UI
      if (step !== currentStep) {
        const prevStep = currentStep
        currentStep = step
        console.log(`[STEP-WATCHER] 📍 Etapa mudou: ${prevStep} → ${step}`)

        // Enviar para o renderer
        if (win) {
          win.webContents.send('form:step', step)
        }
      }
    } catch (error) {
      // Ignorar erros intermitentes de navegação
      // console.log('[STEP-WATCHER] ⚠️ Erro ao detectar etapa:', error.message)
    }
  }, 600)
}

function stopFormStepWatcher() {
  if (stepWatcherInterval) {
    clearInterval(stepWatcherInterval)
    stepWatcherInterval = null
    console.log('[STEP-WATCHER] ⏹️ Monitoramento de etapas parado')
  }
}

// === Polling de allowExit ===
// Real-time listener para allowExit
function startAllowExitRealtime() {
  // Parar listener anterior se existir
  stopAllowExitRealtime()

  console.log('[ALLOW-EXIT] 📡 Iniciando listener real-time do Firestore')
  console.log('[ALLOW-EXIT] 🔍 Verificando variáveis:', { db: !!db, doc: !!doc, onSnapshot: !!onSnapshot })

  try {
    const docRef = doc(db, 'config', 'simulados')
    console.log('[ALLOW-EXIT] 📄 Documento referência criada:', docRef.path)

    unsubscribeFirestore = onSnapshot(docRef, (docSnap) => {
      console.log('[ALLOW-EXIT] 📥 Snapshot recebido, exists:', docSnap.exists())

      if (docSnap.exists()) {
        const data = docSnap.data()
        console.log('[ALLOW-EXIT] 📊 Dados do documento:', data)
        const newAllowExit = data.allowExit || false

        // Se mudou, atualizar e notificar
        if (newAllowExit !== CONFIG.allowExit) {
          const prev = CONFIG.allowExit
          CONFIG.allowExit = newAllowExit
          console.log(`[ALLOW-EXIT] 🔄 allowExit mudou (real-time): ${prev} → ${newAllowExit}`)

          // Notificar o renderer INSTANTANEAMENTE
          if (win) {
            win.webContents.send('allow-exit:changed', newAllowExit)
          }
        }
      } else {
        console.log('[ALLOW-EXIT] ⚠️ Documento não existe no Firestore')
      }
    }, (error) => {
      console.error('[ALLOW-EXIT] ❌ Erro no listener:', error.message)
      console.error('[ALLOW-EXIT] Stack trace:', error.stack)
    })

    console.log('[ALLOW-EXIT] ✅ Listener registrado com sucesso')
  } catch (error) {
    console.error('[ALLOW-EXIT] ❌ ERRO ao criar listener:', error)
    console.error('[ALLOW-EXIT] Stack trace:', error.stack)
  }
}

function stopAllowExitRealtime() {
  if (unsubscribeFirestore) {
    unsubscribeFirestore()
    unsubscribeFirestore = null
    console.log('[ALLOW-EXIT] ⏹️ Listener real-time parado')
  }
}

// === IPC ===
ipcMain.handle('get-config', async () => {
  console.log('[IPC] get-config chamado, retornando:', { links: CONFIG.links.length, allowExit: CONFIG.allowExit })

  // Enviar estado inicial do allowExit para o renderer
  if (win) {
    setTimeout(() => {
      console.log('[IPC] Enviando estado inicial allowExit:', CONFIG.allowExit)
      win.webContents.send('allow-exit:changed', CONFIG.allowExit)
    }, 100)
  }

  return { links: CONFIG.links }
})

ipcMain.handle('start-exam', async (_evt, examUrl) => {
  console.log('[DEBUG] start-exam chamado com URL:', examUrl)

  if (!isAllowedMainNavigation(examUrl)) {
    console.error('[DEBUG] Domínio não permitido:', examUrl)
    throw new Error('Domínio não permitido para prova.')
  }

  examSubmitted = false
  currentStep = 1 // Resetar etapa ao iniciar nova prova
  requestCount = 0 // Resetar contador de requisições
  formResponseCount = 0 // Resetar contador de formResponse

  // Parar watcher anterior se existir (importante para evitar múltiplos watchers)
  stopFormStepWatcher()

  // Enviar contadores iniciais para UI
  if (win) {
    win.webContents.send('request:count', requestCount)
    win.webContents.send('form:step', currentStep)
  }

  if (!win) {
    console.error('[DEBUG] Janela principal não existe!')
    return
  }

  console.log('[DEBUG] Criando BrowserView...')

  // Criar/reatribuir BrowserView para o exame
  if (!view) {
    view = new BrowserView({
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        devTools: IS_DEV
      }
    })
    win.setBrowserView(view)
    console.log('[DEBUG] BrowserView criado e anexado à janela')
  }

  const bounds = win.getContentBounds()
  console.log('[DEBUG] Window bounds:', bounds)

  // IMPORTANTE: BrowserView começa abaixo do header fixo e usa altura reduzida
  // Isso garante que o header permaneça acessível para os botões Admin e Encerrar
  view.setBounds({
    x: 0,
    y: HEADER_HEIGHT,
    width: bounds.width,
    height: bounds.height - HEADER_HEIGHT
  })
  console.log('[DEBUG] BrowserView bounds definidos:', {
    x: 0,
    y: HEADER_HEIGHT,
    width: bounds.width,
    height: bounds.height - HEADER_HEIGHT
  })

  view.setAutoResize({
    width: true,
    height: true,
    vertical: true,
    horizontal: true
  })

  // Bloquear popups do view também
  view.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

  // Monitorar requisições de rede
  view.webContents.session.webRequest.onCompleted((details) => {
    // Contar apenas requisições do tipo documento ou XHR/fetch
    if (details.resourceType === 'mainFrame' || details.resourceType === 'subFrame' || details.resourceType === 'xhr') {
      requestCount++
      console.log(`[REQUEST-COUNTER] 📊 Requisição #${requestCount}: ${details.url}`)

      // Detectar requisições formResponse para incrementar etapa
      if (details.url.includes('/formResponse')) {
        formResponseCount++
        currentStep = formResponseCount + 1 // Etapa = número de formResponses + 1
        console.log(`[FORM-STEP] 📋 formResponse detectado! Etapa atualizada: ${currentStep}`)

        // Enviar nova etapa para UI
        if (win) {
          win.webContents.send('form:step', currentStep)
        }
      }

      // Enviar atualização de contador para UI
      if (win) {
        win.webContents.send('request:count', requestCount)
      }
    }
  })

  // DESABILITADO: Monitoramento de etapas via DOM (agora usando formResponse)
  // startFormStepWatcher(view.webContents)

  // Monitorar navegações para detectar submissão
  const checkSubmitted = (navigatedUrl) => {
    try {
      const u = new URL(navigatedUrl)
      const p = u.pathname

      // Detectar se o formulário foi enviado
      if (
        p.includes('/formResponse') ||
        (u.searchParams.get('submitted') === '1') ||
        p.includes('/closedform')
      ) {
        if (!examSubmitted) {
          examSubmitted = true
          if (win) win.webContents.send('exam-submitted')
          console.log('[FLOW] ✅ Formulário enviado!')
        }
      }
    } catch {}
  }

  view.webContents.on('did-navigate', (_e, urlStr) => {
    console.log('[DEBUG] BrowserView navegou para:', urlStr)
    checkSubmitted(urlStr)
  })
  view.webContents.on('did-navigate-in-page', (_e, urlStr) => {
    console.log('[DEBUG] BrowserView navegação interna:', urlStr)
    checkSubmitted(urlStr)
  })

  console.log('[DEBUG] Carregando URL no BrowserView:', examUrl)
  await view.webContents.loadURL(examUrl)
  console.log('[DEBUG] URL carregada com sucesso!')

  return { ok: true }
})

ipcMain.handle('request-close', async () => {
  if (!win) return { ok: false }

  try {
    console.log('[CLOSE] 🔍 Verificando permissão no Firebase...')

    // Buscar allowExit atualizado do Firestore
    const response = await fetch(FIRESTORE_API_URL, {
      method: 'GET',
      headers: {
        'Cache-Control': 'no-cache',
        'Accept': 'application/json'
      },
      cache: 'no-store'
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const data = await response.json()
    const allowExit = data.fields?.allowExit?.booleanValue || false

    console.log('[CLOSE] allowExit no Firebase:', allowExit)

    if (!allowExit) {
      console.log('[CLOSE] ❌ Encerramento BLOQUEADO')
      dialog.showMessageBoxSync(win, {
        type: 'warning',
        title: 'Encerramento Bloqueado',
        message: 'O professor bloqueou o encerramento.',
        detail: 'Aguarde a liberação do professor.',
        buttons: ['OK']
      })
      return { ok: false, blocked: true }
    }

    // Permitido
    console.log('[CLOSE] ✅ Encerramento PERMITIDO')
    win.close()
    return { ok: true }

  } catch (error) {
    console.error('[CLOSE] ⚠️ Erro ao verificar:', error.message)

    // Fallback: usar CONFIG local
    if (!CONFIG.allowExit) {
      dialog.showMessageBoxSync(win, {
        type: 'warning',
        title: 'Encerramento Bloqueado',
        message: 'O professor bloqueou o encerramento.',
        detail: 'Aguarde a liberação do professor.',
        buttons: ['OK']
      })
      return { ok: false, blocked: true }
    }

    win.close()
    return { ok: true }
  }
})

ipcMain.handle('reset-prova', async () => {
  console.log('[RESET] Resetando prova e voltando ao menu...')

  // Parar monitoramento de etapas
  stopFormStepWatcher()

  // Limpar BrowserView
  if (view && win) {
    win.removeBrowserView(view)
    view.webContents.destroy()
    view = null
    console.log('[RESET] BrowserView removido e destruído')
  }

  // Resetar estados
  examSubmitted = false
  currentStep = 1
  requestCount = 0
  formResponseCount = 0

  // Enviar reset dos contadores para UI
  if (win) {
    win.webContents.send('request:count', requestCount)
    win.webContents.send('form:step', currentStep)
  }

  console.log('[RESET] ✅ Prova resetada com sucesso')
  return { ok: true }
})
