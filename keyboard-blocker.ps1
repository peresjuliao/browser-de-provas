# Script PowerShell para bloquear teclas do Windows durante a prova
# DEVE SER EXECUTADO COMO ADMINISTRADOR

Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Windows.Forms;

public class KeyboardBlocker {
    private const int WH_KEYBOARD_LL = 13;
    private const int WM_KEYDOWN = 0x0100;

    private static LowLevelKeyboardProc _proc = HookCallback;
    private static IntPtr _hookID = IntPtr.Zero;

    public delegate IntPtr LowLevelKeyboardProc(int nCode, IntPtr wParam, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    private static extern IntPtr SetWindowsHookEx(int idHook, LowLevelKeyboardProc lpfn, IntPtr hMod, uint dwThreadId);

    [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool UnhookWindowsHookEx(IntPtr hhk);

    [DllImport("user32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    private static extern IntPtr CallNextHookEx(IntPtr hhk, int nCode, IntPtr wParam, IntPtr lParam);

    [DllImport("kernel32.dll", CharSet = CharSet.Auto, SetLastError = true)]
    private static extern IntPtr GetModuleHandle(string lpModuleName);

    [DllImport("user32.dll")]
    private static extern short GetAsyncKeyState(int vKey);

    public static void Start() {
        _hookID = SetHook(_proc);
    }

    public static void Stop() {
        UnhookWindowsHookEx(_hookID);
    }

    private static IntPtr SetHook(LowLevelKeyboardProc proc) {
        using (var curProcess = System.Diagnostics.Process.GetCurrentProcess())
        using (var curModule = curProcess.MainModule) {
            return SetWindowsHookEx(WH_KEYBOARD_LL, proc, GetModuleHandle(curModule.ModuleName), 0);
        }
    }

    private static IntPtr HookCallback(int nCode, IntPtr wParam, IntPtr lParam) {
        if (nCode >= 0 && wParam == (IntPtr)WM_KEYDOWN) {
            int vkCode = Marshal.ReadInt32(lParam);

            // Bloquear tecla Windows (VK_LWIN = 91, VK_RWIN = 92)
            if (vkCode == 91 || vkCode == 92) {
                return (IntPtr)1;
            }

            // Bloquear Alt+Tab (VK_TAB = 9, VK_MENU = 18)
            if (vkCode == 9 && (GetAsyncKeyState(18) & 0x8000) != 0) {
                return (IntPtr)1;
            }

            // Bloquear Ctrl+Esc (VK_ESCAPE = 27, VK_CONTROL = 17)
            if (vkCode == 27 && (GetAsyncKeyState(17) & 0x8000) != 0) {
                return (IntPtr)1;
            }

            // Bloquear Ctrl+Shift+Esc (Task Manager)
            if (vkCode == 27 &&
                (GetAsyncKeyState(17) & 0x8000) != 0 &&
                (GetAsyncKeyState(16) & 0x8000) != 0) {
                return (IntPtr)1;
            }
        }
        return CallNextHookEx(_hookID, nCode, wParam, lParam);
    }
}
"@ -ReferencedAssemblies System.Windows.Forms

# Verificar se é admin
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "ERRO: Este script precisa ser executado como Administrador!" -ForegroundColor Red
    Write-Host "Clique com botão direito e selecione 'Executar como Administrador'" -ForegroundColor Yellow
    pause
    exit 1
}

Write-Host "=== Bloqueador de Teclado para Provas ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Bloqueios ativos:" -ForegroundColor Green
Write-Host "  - Tecla Windows (Win)" -ForegroundColor Yellow
Write-Host "  - Alt + Tab" -ForegroundColor Yellow
Write-Host "  - Ctrl + Esc (Menu Iniciar)" -ForegroundColor Yellow
Write-Host "  - Ctrl + Shift + Esc (Task Manager)" -ForegroundColor Yellow
Write-Host ""
Write-Host "Para DESBLOQUEAR: Pressione Ctrl+C nesta janela" -ForegroundColor Red
Write-Host ""

# Iniciar hook
[KeyboardBlocker]::Start()

Write-Host "Bloqueio ATIVADO! Aguardando..." -ForegroundColor Green

# Manter rodando
try {
    while ($true) {
        Start-Sleep -Seconds 1
    }
} finally {
    [KeyboardBlocker]::Stop()
    Write-Host "Bloqueio DESATIVADO!" -ForegroundColor Yellow
}
