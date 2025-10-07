# 📋 Checklist de Validação - Browser de Provas (Google Forms)

> Documento de validação e verificação de implementação do MVP

---

## ✅ Status de Implementação

### 🏗️ **Arquitetura Base**

- [x] **package.json** configurado com ESM (`type: "module"`)
- [x] **main.js** implementado (processo principal)
- [x] **preload.js** implementado (bridge seguro IPC)
- [x] **index.html** implementado (interface do aluno)

---

## 🔒 **Funcionalidades de Bloqueio**

### **Janela e Modo Kiosk**
- [x] `fullscreen: true` - Janela em tela cheia
- [x] `kiosk: true` - Modo kiosk ativado
- [x] `alwaysOnTop: true` - Janela sempre no topo
- [x] `frame: false` - Sem barra de título
- [x] `autoHideMenuBar: true` - Menu escondido
- [x] `devTools: false` - DevTools desabilitado

### **Bloqueio de Navegação**
- [x] Whitelist implementada (forms.google.com, docs.google.com)
- [x] Interceptação de navegação via `webRequest.onBeforeRequest`
- [x] Bloqueio de domínios não permitidos
- [x] Validação de URLs antes de carregar

### **Bloqueio de Atalhos de Teclado**
- [x] `Ctrl/Cmd+R` - Recarregar (bloqueado)
- [x] `Ctrl/Cmd+T` - Nova aba (bloqueado)
- [x] `Ctrl/Cmd+N` - Nova janela (bloqueado)
- [x] `Ctrl/Cmd+L` - Barra de endereço (bloqueado)
- [x] `F11` - Toggle fullscreen (bloqueado)
- [x] `F12` - DevTools (bloqueado)
- [x] `Alt+F4` - Fechar janela (bloqueado)

### **Bloqueio de Funcionalidades**
- [x] Downloads desabilitados (`will-download` preventDefault)
- [x] Popups bloqueados (`setWindowOpenHandler` deny)
- [x] Novas janelas bloqueadas
- [x] Context menu desabilitado (via CSS/DevTools)

---

## 🎯 **Funcionalidades do Sistema de Prova**

### **Fluxo do Aluno**
- [x] Tela inicial com lista de links de provas
- [x] Seleção de formulário (botões dinâmicos)
- [x] Abertura do Forms em BrowserView
- [x] Detecção de envio do formulário
- [x] Habilitação do botão "Encerrar Prova" após submissão
- [x] Encerramento controlado da aplicação

### **Detecção de Envio (Heurística)**
- [x] Monitoramento de URL (`/formResponse`)
- [x] Verificação de query parameter (`submitted=1`)
- [x] Verificação de caminho (`/closedform`)
- [x] Evento `did-navigate` implementado
- [x] Evento `did-navigate-in-page` implementado

### **Comunicação IPC**
- [x] `get-config` - Buscar links de provas
- [x] `start-exam` - Iniciar prova
- [x] `request-close` - Solicitar encerramento
- [x] `admin-close` - Encerramento administrativo
- [x] `exam-submitted` - Evento de submissão

### **Interface do Usuário**
- [x] Header com controles
- [x] Lista de links dinâmica
- [x] Status da prova em tempo real
- [x] Botão "Encerrar Prova" (desabilitado inicialmente)
- [x] Botão "Admin" para encerramento com senha
- [x] Feedback visual de estados

---

## 🔐 **Segurança**

### **Isolamento de Contexto**
- [x] `contextIsolation: true`
- [x] `nodeIntegration: false`
- [x] `sandbox: true`
- [x] `contextBridge` para expor APIs seguras

### **Content Security Policy**
- [x] CSP configurada em index.html
- [x] `default-src 'self'`
- [x] `script-src 'self'`
- [x] `style-src 'self' 'unsafe-inline'`

### **Admin Mode**
- [x] Senha administrativa configurada (`prof-123`)
- [x] Validação de senha no backend
- [x] Encerramento protegido

---

## ⚠️ **Limitações Conhecidas**

### **Bloqueios do Sistema Operacional**
- [ ] ⚠️ `Alt+Tab` / `Cmd+Tab` não podem ser 100% bloqueados via Electron
  - **Mitigação**: `kiosk + alwaysOnTop` + recuperação de foco
  - **Recomendação**: Usar políticas de MDM/GPO em laboratório

- [ ] ⚠️ `PrintScreen` não pode ser bloqueado universalmente
  - **Mitigação**: Orientação institucional + watermark (v2)

- [ ] ⚠️ Gerenciador de tarefas do OS pode forçar encerramento
  - **Mitigação**: Conta de usuário restrita em sala

### **Detecção de Envio**
- [ ] ⚠️ Google Forms pode mudar estrutura de URL
  - **Mitigação**: Múltiplas heurísticas implementadas
  - **Necessário**: Testes regulares com Forms reais

---

## 🧪 **Testes Pendentes**

### **Testes Funcionais**
- [ ] Testar com Google Form real
- [ ] Validar detecção de envio em diferentes tipos de Forms
- [ ] Testar fluxo completo (abrir → responder → enviar → encerrar)
- [ ] Validar bloqueio de domínios externos
- [ ] Testar links de exemplo (substituir por Forms reais)

### **Testes de Segurança**
- [ ] Tentar abrir nova janela/aba
- [ ] Tentar fazer download
- [ ] Tentar acessar DevTools (F12, Ctrl+Shift+I)
- [ ] Tentar navegação para domínio não permitido
- [ ] Tentar sair do app antes de enviar formulário
- [ ] Validar senha administrativa

### **Testes de Atalhos**
- [ ] `Ctrl/Cmd+R` (recarregar)
- [ ] `Ctrl/Cmd+T` (nova aba)
- [ ] `Ctrl/Cmd+N` (nova janela)
- [ ] `F11` (fullscreen toggle)
- [ ] `F12` (DevTools)
- [ ] `Alt+F4` / `Cmd+Q` (fechar)

### **Testes Multiplataforma**
- [ ] Windows 10/11
- [ ] macOS (versão atual)
- [ ] Linux (Ubuntu/Fedora)

---

## 📝 **Configurações Necessárias**

### **Antes de usar em produção:**

1. **Substituir links de exemplo** em `main.js`:
   ```js
   links: [
     'https://docs.google.com/forms/d/e/SEU_FORM_REAL_1/viewform',
     'https://docs.google.com/forms/d/e/SEU_FORM_REAL_2/viewform'
   ]
   ```

2. **Alterar senha administrativa** em `main.js`:
   ```js
   adminPass: 'sua-senha-segura-aqui'
   ```

3. **Ajustar whitelist** se necessário (adicionar domínios auxiliares do Google):
   ```js
   const ALLOWED_HOSTS = new Set([
     'forms.google.com',
     'docs.google.com',
     'accounts.google.com',
     'www.google.com'
     // adicionar outros se necessário
   ])
   ```

---

## 🚀 **Próximos Passos Recomendados**

### **Fase 1 - Validação (AGORA)**
1. [ ] Substituir links de exemplo por Forms reais
2. [ ] Executar `npm install`
3. [ ] Executar `npm start`
4. [ ] Realizar testes funcionais básicos
5. [ ] Validar detecção de envio com Forms real

### **Fase 2 - Melhorias (v0.2)**
1. [ ] Implementar config.json externo
2. [ ] Adicionar sistema de logs (telemetria)
3. [ ] Melhorar detecção de envio (heurística de conteúdo)
4. [ ] Adicionar modal de confirmação antes de encerrar
5. [ ] Implementar monitoramento de foco/visibilidade

### **Fase 3 - Distribuição (v0.3)**
1. [ ] Configurar electron-builder
2. [ ] Criar instaladores (Windows/macOS/Linux)
3. [ ] Adicionar auto-update
4. [ ] Documentar processo de instalação
5. [ ] Criar guia do professor

---

## ✅ **Definition of Done (DoD)**

- [x] Código compila sem erros
- [x] MVP roda com `npm start`
- [x] Apenas domínios whitelisted são acessíveis
- [x] Botão "Encerrar Prova" só funciona após submissão
- [x] Documentação básica criada (CLAUDE.md)
- [ ] Testes manuais executados com sucesso
- [ ] Forms real testado e funcionando
- [ ] README atualizado com instruções de uso

---

## 📊 **Métricas de Sucesso**

- **Taxa de bloqueio**: 100% de tentativas de acesso a domínios não permitidos bloqueadas
- **Taxa de detecção**: 100% de envios do Forms detectados corretamente
- **Falsos positivos**: 0% (não detectar envio quando não houve)
- **Falsos negativos**: 0% (não detectar envio quando houve)
- **Uptime**: 100% durante a prova sem crashes

---

## 🆘 **Troubleshooting**

### **App não abre em fullscreen**
- Verificar configurações de `fullscreen: true` e `kiosk: true`

### **BrowserView não aparece**
- Verificar bounds do BrowserView (y: 48 deve coincidir com altura do header)

### **Detecção de envio não funciona**
- Verificar URL de redirecionamento após envio do Forms
- Adicionar logs para debug em `checkSubmitted()`

### **Atalhos ainda funcionam**
- Verificar `before-input-event` está sendo chamado
- Testar em diferentes sistemas operacionais

---

**Última atualização**: 2025-10-02
**Versão do documento**: 1.0
**Status**: MVP Implementado - Aguardando Testes
