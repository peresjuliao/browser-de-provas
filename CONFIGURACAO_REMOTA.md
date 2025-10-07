# 🌐 Configuração Remota de Simulados

Este documento explica como configurar os simulados remotamente nos laboratórios.

## 📋 Opções de Configuração

O sistema carrega a configuração nesta ordem de prioridade:

1. **URL Remota** (variável de ambiente `CONFIG_URL`)
2. **Arquivo Local** (`config.json` no diretório do app)
3. **Configuração Padrão** (hardcoded no código)

---

## 🌍 Opção 1: Servidor Web (Recomendado)

### Vantagens
✅ Atualização centralizada
✅ Não precisa acessar cada PC
✅ Atualização em tempo real

### Como Usar

#### 1. Crie um arquivo `config.json` no seu servidor:

```json
{
  "adminPass": "sua-senha-admin",
  "links": [
    "https://docs.google.com/forms/d/e/SIMULADO_1/viewform",
    "https://docs.google.com/forms/d/e/SIMULADO_2/viewform",
    "https://docs.google.com/forms/d/e/SIMULADO_3/viewform"
  ]
}
```

#### 2. Hospede o arquivo em um servidor web acessível pelos PCs do laboratório

Exemplos:
- Google Drive (link público)
- Dropbox (link público)
- Servidor da instituição
- GitHub Pages
- Netlify/Vercel

#### 3. Configure a variável de ambiente nos PCs do laboratório

**Windows (PowerShell como Administrador):**
```powershell
setx CONFIG_URL "https://seuservidor.com/provas/config.json" /M
```

**macOS/Linux:**
```bash
export CONFIG_URL="https://seuservidor.com/provas/config.json"
```

**Ou crie um script de inicialização:**

Windows (`iniciar-prova.bat`):
```batch
@echo off
set CONFIG_URL=https://seuservidor.com/provas/config.json
start "" "C:\Caminho\Para\BrowserDeProvas.exe"
```

macOS/Linux (`iniciar-prova.sh`):
```bash
#!/bin/bash
export CONFIG_URL="https://seuservidor.com/provas/config.json"
npm start
```

---

## 📁 Opção 2: Arquivo Local/Rede

### Vantagens
✅ Funciona sem internet
✅ Mais simples para redes locais

### Como Usar

#### 1. Crie um arquivo `config.json` no mesmo diretório do executável:

```json
{
  "adminPass": "sua-senha-admin",
  "links": [
    "https://docs.google.com/forms/d/e/SIMULADO_1/viewform",
    "https://docs.google.com/forms/d/e/SIMULADO_2/viewform"
  ]
}
```

#### 2. Distribua o arquivo via:

- **Pasta compartilhada de rede**: Copie `config.json` para `\\servidor\provas\config.json`
- **Script de sincronização**: Use `rsync`, `robocopy`, ou script customizado
- **Instalador**: Inclua o `config.json` no pacote de instalação

#### Exemplo com caminho de rede (Windows):

Modifique `main.js` linha 16:
```javascript
const LOCAL_CONFIG_PATH = '\\\\servidor\\provas\\config.json'
```

---

## 🔄 Como Atualizar os Simulados

### Método 1: URL Remota
1. Edite o arquivo `config.json` no seu servidor
2. Adicione/remova links
3. Salve o arquivo
4. **Os alunos reiniciam o app** → Links atualizados automaticamente!

### Método 2: Arquivo Local
1. Atualize o `config.json`
2. Distribua para todos os PCs via:
   - Script de deploy
   - Pasta compartilhada
   - Manualmente

---

## 📝 Formato do config.json

```json
{
  "adminPass": "senha-admin-123",
  "links": [
    "URL_DO_GOOGLE_FORMS_1",
    "URL_DO_GOOGLE_FORMS_2",
    "URL_DO_GOOGLE_FORMS_3"
  ]
}
```

### Campos

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `adminPass` | string | Senha para encerramento administrativo |
| `links` | array | Lista de URLs dos Google Forms |

---

## 🧪 Testando a Configuração

### Teste Local
```bash
# Crie um config.json no diretório do projeto
echo '{"adminPass":"teste","links":["https://docs.google.com/forms/d/..."]}' > config.json

# Execute o app
npm start

# Verifique os logs no console:
# [CONFIG] ✅ Carregado de arquivo local: 1 simulados
```

### Teste com URL Remota
```bash
# No terminal:
export CONFIG_URL="https://raw.githubusercontent.com/usuario/repo/main/config.json"
npm start

# Verifique os logs:
# [CONFIG] ✅ Carregado de URL remota: 3 simulados
```

---

## ⚠️ Troubleshooting

### "Usando configuração padrão"
**Causa**: Nenhum `config.json` encontrado e sem `CONFIG_URL`
**Solução**: Verifique se o arquivo existe ou se a variável de ambiente está configurada

### "Erro ao carregar configuração"
**Causa**: JSON inválido ou servidor inacessível
**Solução**: Valide o JSON em https://jsonlint.com

### Links não aparecem
**Causa**: Formato incorreto do `config.json`
**Solução**: Verifique se `links` é um array de strings

---

## 🚀 Deploy em Produção

### Checklist

- [ ] Criar `config.json` com links reais
- [ ] Testar localmente
- [ ] Hospedar em servidor (se usar URL remota)
- [ ] Configurar variável de ambiente nos PCs (se usar URL)
- [ ] Testar em um PC do laboratório
- [ ] Distribuir para todos os PCs
- [ ] Documentar para equipe técnica

---

## 📚 Exemplos Práticos

### Exemplo 1: Google Drive

1. Faça upload do `config.json` no Drive
2. Configure para "Qualquer pessoa com o link pode visualizar"
3. Copie o link de compartilhamento
4. Converta para link direto:
   ```
   De: https://drive.google.com/file/d/FILE_ID/view?usp=sharing
   Para: https://drive.google.com/uc?export=download&id=FILE_ID
   ```
5. Use como `CONFIG_URL`

### Exemplo 2: GitHub Pages

```bash
# Crie um repositório público
git init provas-config
cd provas-config

# Crie config.json
cat > config.json << 'EOF'
{
  "adminPass": "prof-2024",
  "links": ["https://forms.gle/exemplo1", "https://forms.gle/exemplo2"]
}
EOF

# Publique
git add .
git commit -m "Config inicial"
git push origin main

# Ative GitHub Pages nas configurações do repo
# Use: https://usuario.github.io/provas-config/config.json
```

---

## 🔐 Segurança

**IMPORTANTE**: O arquivo `config.json` contém a senha administrativa!

- Não exponha em repositórios públicos se a senha for sensível
- Use HTTPS para URLs remotas
- Considere criptografar a senha (futuro)
- Restrinja acesso ao servidor web

---

**Última atualização**: 2025-10-02
**Versão do app**: 0.2.0
