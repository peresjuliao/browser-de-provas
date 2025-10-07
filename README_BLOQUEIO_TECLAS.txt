═══════════════════════════════════════════════════════════════
  BROWSER DE PROVAS - BLOQUEIO DE TECLAS ALT+TAB E WINDOWS
═══════════════════════════════════════════════════════════════

🔒 COMO BLOQUEAR ALT+TAB E TECLA WINDOWS
──────────────────────────────────────────────────────────────

O Electron NÃO consegue bloquear essas teclas nativamente.
Solução: Script PowerShell incluído no instalador.

══════════════════════════════════════════════════════════════
  MODO DE USO RÁPIDO (RECOMENDADO)
══════════════════════════════════════════════════════════════

1. Vá para a pasta de instalação:
   C:\Users\<USUARIO>\AppData\Local\Programs\Browser de Provas\resources\app\

2. Clique com BOTÃO DIREITO em "start-prova.bat"

3. Selecione "Executar como Administrador"

4. O bloqueio será ativado E o app abrirá automaticamente

5. Para desbloquear: Feche a janela do script (Ctrl+C ou X)

══════════════════════════════════════════════════════════════
  O QUE É BLOQUEADO
══════════════════════════════════════════════════════════════

✓ Tecla Windows (Win esquerda/direita)
✓ Alt + Tab (troca de janelas)
✓ Ctrl + Esc (Menu Iniciar)
✓ Ctrl + Shift + Esc (Gerenciador de Tarefas)

══════════════════════════════════════════════════════════════
  CONFIGURAÇÃO PERMANENTE (LABORATÓRIOS)
══════════════════════════════════════════════════════════════

Para criar atalho no Menu Iniciar que já ativa o bloqueio:

1. Copie "start-prova.bat" para:
   C:\ProgramData\Microsoft\Windows\Start Menu\Programs\

2. Clique com botão direito no arquivo → Criar atalho

3. No atalho: Botão direito → Propriedades → Avançado

4. Marque "Executar como administrador" → OK

5. Renomeie para "Browser de Provas (Modo Seguro)"

Agora os alunos podem clicar no atalho e o bloqueio é
ativado automaticamente!

══════════════════════════════════════════════════════════════
  DESBLOQUEAR (EMERGÊNCIA)
══════════════════════════════════════════════════════════════

Método 1: Feche a janela do PowerShell (Ctrl+C)

Método 2: Abra CMD como Admin e execute:
   taskkill /f /im powershell.exe

Método 3: Reinicie o computador

══════════════════════════════════════════════════════════════
  IMPORTANTE
══════════════════════════════════════════════════════════════

⚠ O script DEVE ser executado como Administrador
⚠ Não feche a janela do PowerShell durante a prova
⚠ O bloqueio persiste até você fechar o script
✓ É seguro - não modifica o sistema permanentemente
✓ Funciona no Windows 10 e 11

══════════════════════════════════════════════════════════════
  LOCALIZAÇÃO DOS ARQUIVOS
══════════════════════════════════════════════════════════════

Após instalar, os arquivos estarão em:

C:\Users\<USUARIO>\AppData\Local\Programs\Browser de Provas\
  └── resources\
       └── app\
            ├── start-prova.bat          (Launcher)
            ├── keyboard-blocker.ps1     (Script de bloqueio)
            └── Browser de Provas.exe    (App principal)

══════════════════════════════════════════════════════════════

Para mais detalhes, consulte: INSTRUCOES_BLOQUEIO.md
