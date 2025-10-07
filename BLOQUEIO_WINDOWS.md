# Bloqueio Completo do Windows para Provas

O Electron **não consegue bloquear 100%** os atalhos do sistema operacional. Para ambiente de prova seguro, use:

## 🔒 Solução 1: Kiosk Mode do Windows (Recomendado)

### Windows 10/11 Pro/Enterprise

**Criar conta Kiosk:**
1. Abra **Configurações** → **Contas** → **Família e outros usuários**
2. Clique em **Configurar um quiosque**
3. Crie nova conta (ex: `aluno-prova`)
4. Selecione o aplicativo: **Browser de Provas**
5. Configure para abrir automaticamente no login

**Resultado:**
- ✅ Bloqueia Ctrl+Alt+Del, Alt+Tab, Win+Tab
- ✅ Oculta barra de tarefas
- ✅ Impede troca de aplicativos
- ✅ Sai apenas com senha do administrador

### Windows 10/11 Home

Use o **AssignedAccess** via PowerShell (Admin):

```powershell
# 1. Criar conta local
$username = "aluno-prova"
$password = ConvertTo-SecureString "senha123" -AsPlainText -Force
New-LocalUser -Name $username -Password $password -PasswordNeverExpires

# 2. Obter ID do app (após instalar Browser de Provas)
Get-StartApps | Where-Object {$_.Name -like "*Browser*"}

# 3. Configurar Kiosk
Set-AssignedAccess -UserName $username -AppUserModelId "TeuAppId"
```

---

## 🔒 Solução 2: Group Policy (GPO) - Ambientes Corporativos

**Para laboratórios de informática:**

1. Abra **gpedit.msc** (Editor de Políticas de Grupo Local)
2. Navegue até:
   ```
   Configuração do Usuário
   → Modelos Administrativos
   → Sistema
   → Opções de Ctrl+Alt+Del
   ```
3. Habilite:
   - ✅ **Remover Gerenciador de Tarefas**
   - ✅ **Remover Bloqueio do Computador**

4. Desabilitar atalhos:
   ```
   Configuração do Usuário
   → Modelos Administrativos
   → Componentes do Windows
   → Explorador de Arquivos
   ```
   - ✅ **Desabilitar tecla Windows**

5. Aplicar: `gpupdate /force`

---

## 🔒 Solução 3: Script PowerShell (Temporário)

Execute **antes de iniciar a prova** (Admin):

```powershell
# Desabilitar Task Manager
reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /t REG_DWORD /d 1 /f

# Ocultar barra de tarefas
$p = Get-Process -Name explorer -ErrorAction SilentlyContinue
if ($p) { Stop-Process -Name explorer -Force }

# Bloquear tecla Windows (requer software de terceiros ou driver)
# Use: https://github.com/microsoft/PowerToys → Keyboard Manager
```

**Reverter após a prova:**
```powershell
reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Policies\System" /v DisableTaskMgr /f
Start-Process explorer.exe
```

---

## 🔒 Solução 4: Software de Terceiros

### Opção A: **Windows SteadyState** (Descontinuado, mas funcional no Win10)
- Download: https://archive.org/details/SteadyState
- Bloqueia tudo, restaura estado após reinício

### Opção B: **Deep Freeze** (Pago)
- https://www.faronics.com/deep-freeze
- Congela o sistema, impede modificações

### Opção C: **AutoHotkey Script** (Grátis)
Crie `bloquear-prova.ahk`:
```ahk
; Bloquear atalhos do Windows
#NoTrayIcon
#Persistent

; Desabilitar tecla Windows
LWin::return
RWin::return

; Desabilitar Alt+Tab
!Tab::return

; Desabilitar Ctrl+Alt+Del (parcial)
^!Delete::return

; Desabilitar Ctrl+Shift+Esc
^+Esc::return

; Desabilitar Alt+F4
!F4::return

; Para sair: Ctrl+Alt+Shift+Q (senha do professor)
^!+q::ExitApp
```

Compile com: https://www.autohotkey.com/

---

## 📋 Checklist para Aplicação de Provas

### Antes da prova (Administrador):
- [ ] Configurar conta Kiosk ou aplicar GPO
- [ ] Testar bloqueios em máquina de teste
- [ ] Configurar links de provas no Firestore
- [ ] Definir senha administrativa no app

### Durante a prova:
- [ ] Aluno faz login na conta restrita
- [ ] App inicia automaticamente em fullscreen
- [ ] Monitor circula pela sala
- [ ] Senha admin disponível apenas com professor

### Após a prova:
- [ ] Reverter bloqueios (se temporários)
- [ ] Coletar logs (opcional)
- [ ] Limpar dados da conta kiosk

---

## ⚠️ Limitações Conhecidas

Mesmo com **todas** as soluções acima:
- ❌ PrintScreen não pode ser 100% bloqueado (use marca d'água na prova)
- ❌ Câmera de celular (supervisão física necessária)
- ❌ Desligamento forçado (segurar botão power)
- ❌ BIOS/UEFI boot (desabilitar no setup do PC)

**Recomendação final:**
- Kiosk Mode (Windows) + App Electron = ~95% de segurança
- Adicione supervisão humana para os 5% restantes

---

## 🚀 Aplicar melhorias no código

Execute:
```bash
npm run build
```

Isso inclui:
- ✅ Bloqueio de Ctrl+Alt+Tab (tentativa)
- ✅ Recuperação agressiva de foco ao perder
- ✅ Bloqueio da tecla Windows (Meta)
