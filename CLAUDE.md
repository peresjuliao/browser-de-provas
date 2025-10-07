# CLAUDE.md

Este arquivo fornece orientações ao Claude Code (claude.ai/code) ao trabalhar com código neste repositório.

## Visão Geral do Projeto

**Browser de Provas** é uma aplicação desktop desenvolvida em Electron (ESM) para realizar provas online de forma segura e isolada. O sistema bloqueia o acesso a outros sites e aplicativos durante a realização de exames no Google Forms, inspirado no LockDown Browser da Respondus.

## Objetivo

Criar um ambiente controlado onde alunos podem:
- Acessar **apenas** links específicos do Google Forms configurados pelo professor
- Realizar provas sem conseguir alternar para outros programas
- Ter o encerramento liberado somente após envio do formulário

## Arquitetura

A aplicação segue a arquitetura padrão de três componentes do Electron:

### **Processo Principal** (`main.js`)
Gerencia todo o ciclo de vida e segurança da aplicação:
- Cria janela em **modo kiosk/fullscreen** com `alwaysOnTop`
- Implementa **whitelist de domínios** (forms.google.com, docs.google.com)
- Bloqueia atalhos de teclado (Ctrl+R, F11, F12, Alt+F4, etc)
- Intercepta e bloqueia downloads
- Impede abertura de novas janelas/popups
- Cria **BrowserView** para renderizar o Google Forms de forma isolada
- Detecta envio do formulário via heurística de URL (`/formResponse`, `submitted=1`)
- Gerencia comunicação IPC com o renderer

### **Preload Script** (`preload.js`)
Bridge de segurança entre processos:
- Usa `contextBridge` para expor API segura ao renderer
- APIs expostas: `getLinks()`, `startExam()`, `onSubmitted()`, `requestClose()`, `adminClose()`
- Mantém isolamento de contexto (`contextIsolation: true`)

### **Processo de Renderização** (`index.html`)
Interface mínima do aluno:
- Exibe lista de links de provas (carregados via IPC)
- Controle de status da prova em tempo real
- Botão "Encerrar Prova" (habilitado apenas após detecção de envio)
- Botão "Admin" para encerramento com senha (`prof-123`)
- Google Forms renderizado em BrowserView abaixo do header (48px)

## Comandos de Desenvolvimento

```bash
# Instalar dependências
npm install

# Iniciar a aplicação em modo kiosk
npm start
```

## Detalhes de Implementação Importantes

### **Segurança**
- **Sistema de Módulos**: ES Modules (ESM) com `type: "module"` no package.json
- **Isolamento**: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`
- **Content Security Policy**: Configurada em index.html
- **Whitelist**: Apenas domínios do Google Forms são permitidos
- **DevTools**: Completamente desabilitados (`devTools: false`)

### **Modo Kiosk**
- `fullscreen: true` - Tela cheia
- `kiosk: true` - Modo quiosque
- `alwaysOnTop: true` - Sempre no topo
- `frame: false` - Sem barra de título
- `autoHideMenuBar: true` - Menu escondido

### **Bloqueios Implementados**
- **Atalhos**: Ctrl/Cmd+R/T/N/L, F11, F12, Alt+F4 (via `before-input-event`)
- **Downloads**: Bloqueados via `will-download` preventDefault
- **Popups**: Bloqueados via `setWindowOpenHandler` (deny)
- **Navegação**: Whitelist via `webRequest.onBeforeRequest`

### **Detecção de Envio do Formulário**
Heurísticas implementadas:
1. URL contém `/formResponse`
2. Query parameter `submitted=1`
3. URL contém `/closedform`

Eventos monitorados:
- `did-navigate` - Navegação completa
- `did-navigate-in-page` - Navegação interna (SPA)

### **Comunicação IPC**
- `get-config` → Retorna links de provas
- `start-exam(url)` → Abre prova no BrowserView
- `exam-submitted` → Evento disparado quando Forms é enviado
- `request-close()` → Tenta encerrar (só funciona após submissão)
- `admin-close(password)` → Encerramento administrativo

## Estrutura de Arquivos

```text
main.js         - Processo principal (kiosk + bloqueios + BrowserView + IPC)
preload.js      - Bridge seguro (contextBridge + IPC)
index.html      - Interface do aluno (lista de provas + controles)
package.json    - Configuração ESM do projeto
VALIDACAO.md    - Checklist de implementação e testes
CLAUDE.md       - Este arquivo
```

## Configuração Antes do Uso

### 1. Substituir Links de Exemplo (main.js:7-10)
```js
links: [
  'https://docs.google.com/forms/d/e/SEU_FORM_REAL_1/viewform',
  'https://docs.google.com/forms/d/e/SEU_FORM_REAL_2/viewform'
]
```

### 2. Alterar Senha Administrativa (main.js:6)
```js
adminPass: 'sua-senha-segura-aqui'
```

### 3. Ajustar Whitelist se Necessário (main.js:14-19)
```js
const ALLOWED_HOSTS = new Set([
  'forms.google.com',
  'docs.google.com',
  'accounts.google.com',
  'www.google.com'
  // adicionar outros domínios auxiliares se necessário
])
```

## Limitações Conhecidas

### ⚠️ Bloqueios do Sistema Operacional
- **Alt+Tab / Cmd+Tab**: Não podem ser 100% bloqueados via Electron puro
  - Mitigação: `kiosk + alwaysOnTop` + recuperação agressiva de foco
  - Recomendação: Usar políticas de MDM/GPO em laboratórios

- **PrintScreen**: Não pode ser bloqueado universalmente
  - Mitigação: Orientação institucional + watermark (v2)

- **Gerenciador de Tarefas**: Pode forçar encerramento
  - Mitigação: Conta de usuário restrita em sala de prova

### ⚠️ Detecção de Envio
- Google Forms pode mudar estrutura de URL sem aviso
- Mitigação: Múltiplas heurísticas implementadas
- Necessário: Testes regulares com Forms reais

## Fluxo Típico de Uso

1. Professor configura links de provas em `main.js`
2. Aluno executa `npm start` → App abre em fullscreen/kiosk
3. Aluno seleciona uma prova da lista
4. Google Forms abre em BrowserView isolado
5. Aluno responde a prova (sem poder sair do app)
6. Aluno clica em "Enviar" no Forms
7. Sistema detecta envio → habilita botão "Encerrar Prova"
8. Aluno clica em "Encerrar Prova" → App fecha

### Encerramento Administrativo
- Botão "Admin" → Digitar senha (`prof-123`) → App fecha imediatamente

## Próximos Passos (Backlog)

### v0.2 - Melhorias
- [ ] Config.json externo para links e senha
- [ ] Sistema de logs/telemetria
- [ ] Detecção de foco perdido com alertas
- [ ] Modal de confirmação antes de encerrar

### v0.3 - Distribuição
- [ ] electron-builder para instaladores
- [ ] Auto-update
- [ ] Guia do professor
- [ ] Documentação de instalação

## Referências Técnicas

- **Electron Docs**: https://www.electronjs.org/docs/latest/
- **BrowserView API**: https://www.electronjs.org/docs/latest/api/browser-view
- **Context Isolation**: https://www.electronjs.org/docs/latest/tutorial/context-isolation
- **Security Best Practices**: https://www.electronjs.org/docs/latest/tutorial/security

## Troubleshooting Comum

### App não abre em fullscreen
→ Verificar `fullscreen: true` e `kiosk: true` em main.js:39-40

### BrowserView não aparece
→ Verificar bounds do BrowserView (y: 48) coincide com altura do header

### Detecção de envio não funciona
→ Adicionar logs em `checkSubmitted()` para debug da URL após envio

### Atalhos ainda funcionam
→ Testar em diferentes sistemas operacionais (limitações por plataforma)

---

**Versão**: 0.1.0 (MVP)
**Última atualização**: 2025-10-02
**Status**: Implementado - Aguardando Testes com Forms Reais
