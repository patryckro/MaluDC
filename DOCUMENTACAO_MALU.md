# 🤖 MALU - ASSISTENTE VIRTUAL

## 📋 Visão Geral

**MALU** é um assistente virtual robusto para Discord, desenvolvido para gerenciamento de controle de ponto de trabalho em servidores. Criado com **Node.js**, **Discord.js** e **SQLite**.

### **Tecnologias**
- **Runtime**: Node.js
- **Bot Framework**: Discord.js (v14)
- **Banco de Dados**: SQLite3 (better-sqlite3)
- **APIs**: AssemblyAI (transcrição de áudio)

---

## 🎯 Funcionalidades Principais

### **1. 🕐 Sistema de Ponto de Trabalho**
- **Abrir Ponto**: Inicia o registro de trabalho
- **Fechar Ponto**: Finaliza o dia e calcula horas trabalhadas
- **Pausar Ponto**: Pausa o registro (em desenvolvimento)
- **Visualizar Status**: Mostra tempo decorrido em tempo real
- **Ranking**: Competição entre colaboradores

### **2. 📊 Folha de Ponto Mensal**
- **Gerar Planilha Excel**: Com formatação profissional
- **Detalhamento Diário**: Data, entrada, saída, pausas e horas
- **Resumo Mensal**: Total de horas e dias trabalhados
- **Envio por DM**: Arquivo enviado em privado

### **3. 🎙️ Transcrição de Áudio**
- **Suporta Múltiplos Formatos**: MP3, WAV, OGG, M4A
- **API AssemblyAI**: Reconhecimento de fala em português
- **Limite**: Máximo 25MB por arquivo
- **Resultado**: Texto formatado em mensagens Discord

### **4. ⚙️ Configuração do Sistema**
- **Painel Persistente**: Mensagem fixo no canal escolhido
- **Atualização em Tempo Real**: Status atualiza automaticamente
- **Permissões**: Apenas admins podem configurar
- **Multi-servidor**: Funciona em múltiplos servidores

### **5. 🏆 Ranking e Estatísticas**
- **Top 10 Colaboradores**: Por pontos acumulados
- **Posição Individual**: Mostrar sua colocação
- **Horas Acumuladas**: Total de horas trabalhadas
- **Badges e Medals**: Diferentes posições (🥇🥈🥉)

### **6. 🔨 Utilitários**
- **Comando Embed**: Criar embeds personalizados
- **Comando Ping**: Verificar latência do bot
- **Comando Rank**: Ver ranking pessoal
- **Help**: Lista de comandos e funcionalidades

---

## 📁 Estrutura do Projeto

```
malu-assistente/
├── commands/
│   ├── config.js          # Configuração do sistema
│   ├── embed.js           # Criar embeds
│   ├── ping.js            # Verificar latência
│   ├── rank.js            # Ranking individual
│   ├── point.js           # Registrar ponto (legado)
│   └── help.js            # Lista de comandos
│
├── events/
│   ├── ready.js           # Bot iniciado
│   └── handleInteractions.js  # Buttons, Modals, Selects
│
├── database/
│   ├── database.js        # Funções SQLite
│   └── pontos.db          # Arquivo de banco de dados
│
├── index.js               # Arquivo principal
├── config.js              # Configurações (TOKEN, etc)
└── package.json
```

---

## 🚀 Comandos Disponíveis

### **Slash Commands (Barra /)**

| Comando | Descrição | Uso |
|---------|-----------|-----|
| `/config` | Configurar painel de ponto | Admin |
| `/embed` | Criar embed personalizado | Todos |
| `/ping` | Verificar latência do bot | Todos |
| `/rank` | Ver ranking pessoal | Todos |
| `/transcribe` | Transcrever áudio | Todos |
| `/help` | Listar todas as funcionalidades | Todos |

### **Interações por Buttons**

| Botão | Ação | Resultado |
|-------|------|-----------|
| 🟢 ABRIR PONTO | Inicia registro | Ponto aberto |
| 🔴 FECHAR PONTO | Finaliza registro | Calcula horas |
| ⏸️ PAUSAR | Pausa registro | Status: pausado |
| 📋 LISTA | Mostra usuários ativos | Ranking em tempo real |
| 📊 FOLHA DE PONTO | Gera Excel | Arquivo enviado por DM |

---

## 💾 Banco de Dados

### **Tabela: `pontos`**
```sql
CREATE TABLE pontos (
    userId TEXT PRIMARY KEY,
    guildId TEXT NOT NULL,
    pontos INTEGER DEFAULT 0,
    horasAtivas INTEGER DEFAULT 0,
    tempoAberto INTEGER DEFAULT 0,
    ultimoAcesso DATETIME DEFAULT CURRENT_TIMESTAMP,
    criadoEm DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### **Tabela: `logs`**
```sql
CREATE TABLE logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guildId TEXT NOT NULL,
    userId TEXT NOT NULL,
    acao TEXT,
    pontos INTEGER,
    dataHora DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### **Tabela: `config`**
```sql
CREATE TABLE config (
    guildId TEXT PRIMARY KEY,
    canalPonto TEXT,
    canalLogs TEXT,
    canalRanking TEXT,
    mensagemId TEXT,
    ativo INTEGER DEFAULT 1
);
```

---

## 📊 Fluxo de Uso Padrão

```
1. Admin configura painel
   ↓
   /config → Seleciona canal

2. Painel criado
   ↓
   Botões ficam disponíveis no canal

3. Colaborador abre ponto
   ↓
   Clica em "🟢 ABRIR PONTO"
   ↓
   Recebe confirmação

4. Trabalha durante o dia
   ↓
   Painel atualiza a cada segundo

5. Colaborador fecha ponto
   ↓
   Clica em "🔴 FECHAR PONTO"
   ↓
   Horas calculadas e pontos acumulados

6. Solicita folha mensal
   ↓
   Usa button "📊"
   ↓
   Arquivo Excel enviado por DM
```

---

## 🔧 Configuração Inicial

### **1. Instalar Dependências**
```bash
npm install
```

### **2. Configurar Variáveis de Ambiente**
Criar arquivo `.env`:
```
DISCORD_TOKEN=seu_token_aqui
ASSEMBLY_AI_KEY=sua_chave_aqui (opcional)
```

### **3. Iniciar o Bot**
```bash
npm start
```

### **4. Usar Comando /config**
- Execute `/config` no servidor
- Selecione o canal para o painel
- Bot criará painel com botões

---

## 🎨 Recursos Visuais

### **Painel de Ponto**
```
┌─────────────────────────────────┐
│     ⏰ CONTROLE DE PONTO        │
│  Clique nos botões abaixo...    │
├─────────────────────────────────┤
│ 💰 Total de Pontos: 450         │
│ ⏰ Horas Ativas: 56h            │
│ 🏆 Ranking: #2                  │
├─────────────────────────────────┤
│ [🟢 ABRIR] [🔴 FECHAR]         │
│ [⏸️ PAUSAR] [📋 LISTA]         │
│ [📊 FOLHA]                      │
└─────────────────────────────────┘
```

### **Folha de Ponto Excel**
```
┌──────┬────────┬────────┬────────┬──────────┐
│ Data │Entrada │ Saída  │ Pausas │Trabalhado│
├──────┼────────┼────────┼────────┼──────────┤
│28/12 │ 08:00  │ 17:00  │ 45min  │ 8h15m    │
│29/12 │ 08:30  │ 17:30  │ 60min  │ 8h30m    │
└──────┴────────┴────────┴────────┴──────────┘
```

---

## 📈 Estatísticas e Métricas

**Rastreamento Automático:**
- ✅ Total de pontos por colaborador
- ✅ Horas trabalhadas acumuladas
- ✅ Tempo em aberto (atual)
- ✅ Data/hora de cada ação
- ✅ Logs de todas as operações

---

## ⚠️ Requisitos e Limitações

### **Requisitos**
- ✅ Node.js v16+
- ✅ Token Discord válido
- ✅ Permissões: Administrator (para config)
- ✅ Chave AssemblyAI (para transcrição)

### **Limitações**
- ❌ Máximo 1 ponto aberto por usuário
- ❌ Arquivo de áudio limitado a 25MB
- ❌ Máximo 10 embeds por mensagem
- ❌ Máximo 25 canais no select menu

---

## 🔐 Segurança

- ✅ Permissões validadas por Discord
- ✅ Dados armazenados localmente
- ✅ Tokens não expostos em código
- ✅ Validação de entrada em formulários
- ✅ Tratamento de erros robusto

---

## 📝 Changelog

### **v1.0.0** (Current)
- ✅ Sistema de ponto funcional
- ✅ Folha de ponto em Excel
- ✅ Transcrição de áudio
- ✅ Ranking de colaboradores
- ✅ Painel persistente
- ✅ Comando /help

### **Planejado**
- 🔲 Pausas detalhadas
- 🔲 Exportar em PDF
- 🔲 Dashboard web
- 🔲 Integração com RH
- 🔲 Notificações automáticas

---

## 🆘 Troubleshooting

### **Bot não conecta**
```bash
# Verifique o token
echo $DISCORD_TOKEN

# Reinicie o bot
npm start
```

### **Erro ao gerar Excel**
```bash
# Instale ExcelJS
npm install exceljs

# Caracteres inválidos? Use hífen em vez de barra
Ponto 12-2025 ✅ (não Ponto 12/2025 ❌)
```

### **Transcrição não funciona**
```bash
# Verifique a chave AssemblyAI
echo $ASSEMBLY_AI_KEY

# Arquivo deve ter < 25MB
# Formatos: MP3, WAV, OGG, M4A
```

---

## 📞 Suporte

Para reportar bugs ou sugerir funcionalidades:
1. Verifique o console para erros
2. Consulte os logs em `pontos.db`
3. Valide as permissões do bot
4. Tente reiniciar o bot

---

## 📜 Licença

MIT License - Livre para usar e modificar

---

**Desenvolvido com ❤️ usando Discord.js e Node.js**
