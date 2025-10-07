# 🔒 Como Bloquear Alt+Tab e Tecla Windows

## ⚠️ IMPORTANTE: Limitações do Electron

O Electron **NÃO consegue bloquear** completamente:
- Alt + Tab (troca de janelas)
- Tecla Windows
- Ctrl + Alt + Del

Esses atalhos são interceptados pelo **Windows antes** de chegar ao aplicativo.

---

## ✅ Solução Implementada: Script PowerShell

O instalador agora inclui:
1. **`keyboard-blocker.ps1`** - Script que bloqueia as teclas em nível de sistema
2. **`start-prova.bat`** - Launcher que inicia o bloqueio + app

---

## 📋 Como Usar (Professor/Administrador)

### Opção 1: Launcher Automático (Recomendado)

1. Vá para a pasta de instalação:
   ```
   C:\Users\<USUARIO>\AppData\Local\Programs\Browser de Provas\
   ```

2. **Clique com botão direito** em `start-prova.bat`

3. Selecione **"Executar como Administrador"**

4. O bloqueio será ativado automaticamente antes do app abrir

5. Para desbloquear: Feche a janela do script (Ctrl+C ou X)

---

### Opção 2: Manual

1. Abra PowerShell **como Administrador**

2. Execute:
   ```powershell
   cd "C:\Users\<USUARIO>\AppData\Local\Programs\Browser de Provas\"
   .\keyboard-blocker.ps1
   ```

3. Em outra janela, abra o **Browser de Provas**

4. Para desbloquear: Pressione **Ctrl+C** no PowerShell

---

## 🔐 O que é Bloqueado

✅ **Tecla Windows** (Win esquerda e direita)
✅ **Alt + Tab** (troca de janelas)
✅ **Ctrl + Esc** (Menu Iniciar)
✅ **Ctrl + Shift + Esc** (Gerenciador de Tarefas)

---

## 🚀 Configuração Permanente (Laboratórios)

Para aplicar automaticamente em todas as máquinas:

### 1. Criar Atalho Administrativo

1. Vá para: `C:\ProgramData\Microsoft\Windows\Start Menu\Programs\`

2. Crie atalho para `start-prova.bat`

3. Clique com botão direito no atalho → **Propriedades**

4. Clique em **Avançado** → Marque **"Executar como administrador"**

5. Renomeie para: **"Browser de Provas (Modo Prova)"**

Agora os alunos podem clicar no atalho do menu iniciar e o bloqueio será ativado automaticamente.

---

### 2. Script de Login Automático (GPO)

Para laboratórios com Active Directory:

1. Copie `start-prova.bat` para:
   ```
   C:\Windows\SYSVOL\domain\scripts\
   ```

2. No **Group Policy Management Editor**:
   ```
   User Configuration
   → Policies
   → Windows Settings
   → Scripts (Logon/Logoff)
   → Logon
   ```

3. Adicione o script `start-prova.bat`

4. Aplique a política para o grupo "Alunos"

---

## 🛑 Como Desbloquear (Emergência)

Se o script travar ou não responder:

### Método 1: Finalizar Processo
```powershell
Stop-Process -Name powershell -Force
```

### Método 2: Reiniciar Explorer
```cmd
taskkill /f /im explorer.exe
start explorer.exe
```

### Método 3: Reiniciar o PC
- Pressione Ctrl+Alt+Del → Reiniciar

---

## ⚙️ Verificação de Funcionamento

1. Execute `start-prova.bat` como Admin

2. Tente pressionar:
   - **Win** → Deve ser bloqueado
   - **Alt+Tab** → Deve ser bloqueado
   - **Ctrl+Esc** → Deve ser bloqueado

3. Se funcionar: ✅ Configurado corretamente!

4. Se não funcionar: Verifique se executou como **Administrador**

---

## 📝 Notas Importantes

- ⚠️ O script **DEVE** rodar como Administrador
- ⚠️ Não feche a janela do PowerShell durante a prova
- ⚠️ O bloqueio persiste até fechar o script (Ctrl+C)
- ✅ É seguro - não modifica o sistema permanentemente
- ✅ Funciona no Windows 10 e 11

---

## 🔄 Atualizar Instalador

Para incluir os scripts no instalador:

```bash
npm run build
```

Os arquivos `keyboard-blocker.ps1` e `start-prova.bat` serão incluídos automaticamente.
