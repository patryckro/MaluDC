const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'pontos.db');
const db = new Database(dbPath);
const onboardDB = require('./database-onboard');

// Habilitar foreign keys
db.pragma('foreign_keys = ON');

// ===== INICIALIZAR BANCO =====
function inicializarBanco() {
  // Tabela de registros de ponto (check-in/check-out)
  db.exec(`
    CREATE TABLE IF NOT EXISTS pontos_registros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId TEXT NOT NULL,
      guildId TEXT NOT NULL,
      data TEXT NOT NULL,
      horaEntrada INTEGER,
      horaSaida INTEGER,
      totalPausas INTEGER DEFAULT 0,
      tempoLiquido INTEGER DEFAULT 0,
      statusAberto INTEGER DEFAULT 0,
      criadoEm DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(userId, guildId, data)
    )
  `);

  // Tabela de pausas (para rastrear cada pausa)
  db.exec(`
    CREATE TABLE IF NOT EXISTS pausas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      registroId INTEGER NOT NULL,
      horaPausa INTEGER NOT NULL,
      horaRetomada INTEGER,
      duracao INTEGER DEFAULT 0,
      FOREIGN KEY(registroId) REFERENCES pontos_registros(id)
    )
  `);

  // Tabela de logs (histórico de ações)
  db.exec(`
    CREATE TABLE IF NOT EXISTS logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId TEXT NOT NULL,
      guildId TEXT NOT NULL,
      acao TEXT NOT NULL,
      dataHora DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tabela de configuração
  db.exec(`
    CREATE TABLE IF NOT EXISTS config (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guildId TEXT UNIQUE NOT NULL,
      canalPonto TEXT,
      mensagemId TEXT,
      ativo INTEGER DEFAULT 1,
      criadoEm DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  try {
    db.exec(onboardDB.schemaOnboard);
    console.log('✅ Tabelas de onboard criadas');
  } catch (err) {
    if (!err.message.includes('already exists')) {
      console.error('❌ Erro ao criar tabelas onboard:', err);
    }
  }

  console.log('✅ Banco de dados de ponto inicializado!');
}

// ===== USER DATABASE CLASS =====
class UserDB {
  /**
   * Obtém a data formatada (YYYY-MM-DD)
   * @param {Date|string} [data] - Data opcional. Se não fornecido, usa hoje
   * @returns {string} Data no formato YYYY-MM-DD
   */
  static obterDataAtual(data = null) {
    if (data === null) {
      // ✅ CORRETO: Usa timezone de São Paulo
      const formatter = new Intl.DateTimeFormat('en-CA', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: 'America/Sao_Paulo'
      });

      return formatter.format(new Date());
      // Resultado: "2025-12-28" (SEMPRE correto em SP)
    }
    else if (typeof data === 'string') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
        throw new Error('Formato de data inválido. Use YYYY-MM-DD');
      }
      return data;
    }
    else if (data instanceof Date) {
      const formatter = new Intl.DateTimeFormat('en-CA', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: 'America/Sao_Paulo'
      });

      return formatter.format(data);
    }
    else {
      throw new Error('Parâmetro data deve ser Date ou string YYYY-MM-DD');
    }
  }

  /**
   * Obtém ou cria registro de ponto do dia
   * @param {string} userId 
   * @param {string} guildId 
   * @param {Date|string} [data] - Data opcional (YYYY-MM-DD ou Date)
   * @returns {object} Registro de ponto
   */
  static obterOuCriar(userId, guildId, data = null) {
    const dataFormatada = this.obterDataAtual(data);
    const stmt = db.prepare(`
      SELECT * FROM pontos_registros 
      WHERE userId = ? AND guildId = ? AND data = ?
    `);

    let registro = stmt.get(userId, guildId, dataFormatada);

    if (!registro) {
      const insert = db.prepare(`
        INSERT INTO pontos_registros (userId, guildId, data)
        VALUES (?, ?, ?)
      `);
      insert.run(userId, guildId, dataFormatada);
      registro = stmt.get(userId, guildId, dataFormatada);
    }

    return registro;
  }

  /**
   * Check-in (entrada)
   * @param {string} userId 
   * @param {string} guildId 
   * @param {Date|string} [data] - Data opcional (YYYY-MM-DD ou Date)
   * @returns {object} Resultado com sucesso, horario, recuperado, etc
   */
  static checkIn(userId, guildId, data = null) {
    const dataFormatada = this.obterDataAtual(data);
    const agora = Date.now();

    const registro = this.obterOuCriar(userId, guildId, dataFormatada);

    // Se já tem um ponto aberto, retorna ele (recuperação após restart)
    if (registro.horaEntrada !== null && registro.statusAberto === 1) {
      const horarioFormatado = new Date(registro.horaEntrada).toLocaleTimeString('pt-BR');
      return {
        sucesso: true,
        horario: horarioFormatado,
        recuperado: true,
        mensagem: `Ponto já aberto desde ${horarioFormatado}`,
        data: dataFormatada
      };
    }

    // Se já fez check-out, NÃO bloqueia, mas avisa
    if (registro.horaSaida !== null) {
      return {
        sucesso: false,
        erro: 'Você já fez check-out hoje. Entre em contato com o Administrador para corrigir.',
        data: dataFormatada,
        jafezCheckout: true
      };
    }

    // Novo check-in (primeira vez do dia)
    const stmt = db.prepare(`
      UPDATE pontos_registros 
      SET horaEntrada = ?, statusAberto = 1, horaSaida = NULL, tempoLiquido = 0, totalPausas = 0
      WHERE userId = ? AND guildId = ? AND data = ?
    `);

    stmt.run(agora, userId, guildId, dataFormatada);
    this.adicionarLog(userId, guildId, '✅ Check-in realizado', dataFormatada);

    return {
      sucesso: true,
      horario: new Date(agora).toLocaleTimeString('pt-BR'),
      recuperado: false,
      data: dataFormatada
    };
  }

  /**
   * Check-out (saída)
   * @param {string} userId 
   * @param {string} guildId 
   * @param {Date|string} [data] - Data opcional (YYYY-MM-DD ou Date)
   * @returns {object} Resultado com sucesso, horario, tempoLiquido, horas, minutos
   */
  static checkOut(userId, guildId, data = null) {
    const dataFormatada = this.obterDataAtual(data);
    const agora = Date.now();

    const registro = this.obterOuCriar(userId, guildId, dataFormatada);

    // Se não fez check-in, não pode fazer check-out
    if (registro.horaEntrada === null) {
      return { sucesso: false, erro: 'Você não fez check-in hoje', data: dataFormatada };
    }

    // Se já fez check-out, não pode fazer novamente
    if (registro.horaSaida !== null) {
      return { sucesso: false, erro: 'Você já fez check-out hoje', data: dataFormatada };
    }

    // Calcula tempo líquido (tempo total - pausas)
    const tempoTotal = agora - registro.horaEntrada;
    const tempoLiquido = tempoTotal - registro.totalPausas;

    const stmt = db.prepare(`
      UPDATE pontos_registros 
      SET horaSaida = ?, statusAberto = 0, tempoLiquido = ?
      WHERE userId = ? AND guildId = ? AND data = ?
    `);

    stmt.run(agora, tempoLiquido, userId, guildId, dataFormatada);

    const horas = Math.floor(tempoLiquido / 1000 / 60 / 60);
    const minutos = Math.floor((tempoLiquido / 1000 / 60) % 60);

    this.adicionarLog(userId, guildId, `🏁 Check-out realizado (${horas}h ${minutos}m)`, dataFormatada);

    return {
      sucesso: true,
      horario: new Date(agora).toLocaleTimeString('pt-BR'),
      tempoLiquido,
      horas,
      minutos,
      data: dataFormatada
    };
  }

  /**
   * ADMIN: Reverter check-out (desfazer saída)
   * @param {string} userId 
   * @param {string} guildId 
   * @param {Date|string} [data] - Data opcional (YYYY-MM-DD ou Date)
   * @returns {object} Resultado com sucesso e detalhes
   */
  static revertarCheckOut(userId, guildId, data = null) {
    const dataFormatada = this.obterDataAtual(data);

    const registro = this.obterOuCriar(userId, guildId, dataFormatada);

    // Se não fez check-in, erro
    if (registro.horaEntrada === null) {
      return { sucesso: false, erro: 'Usuário não tem check-in neste dia', data: dataFormatada };
    }

    // Se não fez check-out, nada para reverter
    if (registro.horaSaida === null) {
      return { sucesso: false, erro: 'Usuário não fez check-out neste dia', data: dataFormatada };
    }

    // Armazena dados antes de reverter
    const horaSaidaAnterior = new Date(registro.horaSaida).toLocaleTimeString('pt-BR');
    const tempoTrabalhadoAnterior = `${Math.floor(registro.tempoLiquido / 1000 / 60 / 60)}h ${Math.floor((registro.tempoLiquido / 1000 / 60) % 60)}m`;

    // Reverte o check-out
    const stmt = db.prepare(`
      UPDATE pontos_registros 
      SET horaSaida = NULL, statusAberto = 1, tempoLiquido = 0
      WHERE userId = ? AND guildId = ? AND data = ?
    `);

    stmt.run(userId, guildId, dataFormatada);

    this.adicionarLog(userId, guildId, `🔄 Check-out revertido (era ${horaSaidaAnterior}, ${tempoTrabalhadoAnterior})`, dataFormatada);

    return {
      sucesso: true,
      mensagem: 'Check-out revertido com sucesso',
      horaSaidaAnterior,
      tempoTrabalhadoAnterior,
      data: dataFormatada
    };
  }

  /**
   * ADMIN: Anular entrada para deletar registro
   * @param {string} userId 
   * @param {string} guildId 
   * @param {Date|string} [data] - Data opcional (YYYY-MM-DD ou Date)
   * @returns {object} Resultado com sucesso
   */
  static anularPonto(userId, guildId, data = null) {
    const dataFormatada = this.obterDataAtual(data);

    const registro = db.prepare(`
      SELECT * FROM pontos_registros 
      WHERE userId = ? AND guildId = ? AND data = ?
    `).get(userId, guildId, dataFormatada);

    if (!registro) {
      return { sucesso: false, erro: 'Nenhum ponto encontrado neste dia', data: dataFormatada };
    }

    // Deleta pausas associadas
    db.prepare(`DELETE FROM pausas WHERE registroId = ?`).run(registro.id);

    // Deleta registro
    db.prepare(`
      DELETE FROM pontos_registros 
      WHERE userId = ? AND guildId = ? AND data = ?
    `).run(userId, guildId, dataFormatada);

    this.adicionarLog(userId, guildId, '❌ Ponto anulado completamente', dataFormatada);

    return {
      sucesso: true,
      mensagem: 'Ponto anulado com sucesso',
      data: dataFormatada
    };
  }

  /**
   * Iniciar pausa
   * @param {string} userId 
   * @param {string} guildId 
   * @param {Date|string} [data] - Data opcional (YYYY-MM-DD ou Date)
   * @returns {object} Resultado com sucesso e horario
   */
  static iniciarPausa(userId, guildId, data = null) {
    const dataFormatada = this.obterDataAtual(data);
    const agora = Date.now();

    const registro = this.obterOuCriar(userId, guildId, dataFormatada);

    if (registro.horaEntrada === null || registro.horaSaida !== null) {
      return { sucesso: false, erro: 'Você não está em horário de trabalho', data: dataFormatada };
    }

    const pausaAberta = db.prepare(`
      SELECT id FROM pausas 
      WHERE registroId = ? AND horaRetomada IS NULL
    `).get(registro.id);

    if (pausaAberta) {
      return { sucesso: false, erro: 'Você já tem uma pausa aberta', data: dataFormatada };
    }

    const insertPausa = db.prepare(`
      INSERT INTO pausas (registroId, horaPausa)
      VALUES (?, ?)
    `);
    insertPausa.run(registro.id, agora);

    this.adicionarLog(userId, guildId, '⏸️ Pausa iniciada', dataFormatada);

    return { sucesso: true, horario: new Date(agora).toLocaleTimeString('pt-BR'), data: dataFormatada };
  }

  /**
   * Retomar de pausa
   * @param {string} userId 
   * @param {string} guildId 
   * @param {Date|string} [data] - Data opcional (YYYY-MM-DD ou Date)
   * @returns {object} Resultado com sucesso, horario e duracao
   */
  static retornarDaPausa(userId, guildId, data = null) {
    const dataFormatada = this.obterDataAtual(data);
    const agora = Date.now();

    const registro = this.obterOuCriar(userId, guildId, dataFormatada);

    if (registro.horaEntrada === null || registro.horaSaida !== null) {
      return { sucesso: false, erro: 'Você não está em horário de trabalho', data: dataFormatada };
    }

    const pausa = db.prepare(`
      SELECT id, horaPausa FROM pausas 
      WHERE registroId = ? AND horaRetomada IS NULL
    `).get(registro.id);

    if (!pausa) {
      return { sucesso: false, erro: 'Você não tem pausa aberta', data: dataFormatada };
    }

    const duracao = agora - pausa.horaPausa;

    const updatePausa = db.prepare(`
      UPDATE pausas 
      SET horaRetomada = ?, duracao = ?
      WHERE id = ?
    `);
    updatePausa.run(agora, duracao, pausa.id);

    const updateRegistro = db.prepare(`
      UPDATE pontos_registros 
      SET totalPausas = totalPausas + ?
      WHERE id = ?
    `);
    updateRegistro.run(duracao, registro.id);

    const minutos = Math.floor(duracao / 1000 / 60);
    this.adicionarLog(userId, guildId, `▶️ Pausa retomada (${minutos}m)`, dataFormatada);

    return { sucesso: true, horario: new Date(agora).toLocaleTimeString('pt-BR'), duracao: minutos, data: dataFormatada };
  }

  /**
   * Obtém registro completo do dia com pausas
   * @param {string} userId 
   * @param {string} guildId 
   * @param {Date|string} [data] - Data opcional (YYYY-MM-DD ou Date)
   * @returns {object} Registro com pausas incluídas
   */
  static obterRegistoDia(userId, guildId, data = null) {
    const dataFormatada = this.obterDataAtual(data);

    const stmt = db.prepare(`
      SELECT * FROM pontos_registros 
      WHERE userId = ? AND guildId = ? AND data = ?
    `);

    const registro = stmt.get(userId, guildId, dataFormatada);

    if (!registro) {
      return null;
    }

    const pausasStmt = db.prepare(`
      SELECT * FROM pausas 
      WHERE registroId = ?
      ORDER BY horaPausa ASC
    `);
    const pausas = pausasStmt.all(registro.id);

    return { ...registro, pausas, data: dataFormatada };
  }

  /**
   * Obtém posição no ranking do dia
   * @param {string} userId 
   * @param {string} guildId 
   * @param {Date|string} [data] - Data opcional (YYYY-MM-DD ou Date)
   * @returns {number} Posição (1º, 2º, 3º, etc)
   */
  static obterPosicao(userId, guildId, data = null) {
    const dataFormatada = this.obterDataAtual(data);

    const stmt = db.prepare(`
      SELECT COUNT(*) as posicao
      FROM pontos_registros
      WHERE guildId = ? AND data = ? AND tempoLiquido > (
        SELECT tempoLiquido FROM pontos_registros 
        WHERE userId = ? AND guildId = ? AND data = ?
      )
    `);

    const resultado = stmt.get(dataFormatada, dataFormatada, userId, guildId, dataFormatada);
    return resultado.posicao + 1;
  }

  /**
   * Obtém ranking do dia
   * @param {string} guildId 
   * @param {Date|string} [data] - Data opcional (YYYY-MM-DD ou Date)
   * @returns {array} Array com top 10 usuários
   */
  static obterRanking(guildId, data = null) {
    const dataFormatada = this.obterDataAtual(data);

    const stmt = db.prepare(`
      SELECT 
        userId, 
        horaEntrada, 
        horaSaida, 
        tempoLiquido, 
        totalPausas,
        CAST(tempoLiquido / 1000 / 60 / 60 AS INTEGER) as horas,
        CAST((tempoLiquido / 1000 / 60) % 60 AS INTEGER) as minutos
      FROM pontos_registros
      WHERE guildId = ? AND data = ?
      ORDER BY tempoLiquido DESC
      LIMIT 10
    `);

    return stmt.all(guildId, dataFormatada);
  }

  /**
   * Obtém relatório mensal
   * @param {string} userId 
   * @param {string} guildId 
   * @param {number} mes - Mês (1-12)
   * @param {number} ano - Ano (ex: 2025)
   * @returns {array} Array com registros do mês
   */
  static obterRelatorioMensal(userId, guildId, mes, ano) {
    const stmt = db.prepare(`
      SELECT 
        data,
        horaEntrada,
        horaSaida,
        tempoLiquido,
        totalPausas,
        CAST(tempoLiquido / 1000 / 60 / 60 AS INTEGER) as horas,
        CAST((tempoLiquido / 1000 / 60) % 60 AS INTEGER) as minutos
      FROM pontos_registros
      WHERE userId = ? AND guildId = ? 
        AND strftime('%m', data) = ? 
        AND strftime('%Y', data) = ?
      ORDER BY data ASC
    `);

    const mesPadronizado = String(mes).padStart(2, '0');
    const anoPadronizado = String(ano);

    return stmt.all(userId, guildId, mesPadronizado, anoPadronizado);
  }

  /**
   * Adiciona log de ação
   * @param {string} userId 
   * @param {string} guildId 
   * @param {string} acao - Descrição da ação
   * @param {Date|string} [data] - Data opcional (YYYY-MM-DD ou Date)
   */
  static adicionarLog(userId, guildId, acao, data = null) {
    const stmt = db.prepare(`
      INSERT INTO logs (userId, guildId, acao)
      VALUES (?, ?, ?)
    `);

    stmt.run(userId, guildId, acao);
  }

  /**
   * Obtém histórico de logs
   * @param {string} userId 
   * @param {string} guildId 
   * @param {number} [limite=20] - Quantidade máxima de logs
   * @returns {array} Array com logs
   */
  static obterLogs(userId, guildId, limite = 20) {
    const stmt = db.prepare(`
      SELECT * FROM logs
      WHERE userId = ? AND guildId = ?
      ORDER BY dataHora DESC
      LIMIT ?
    `);

    return stmt.all(userId, guildId, limite);
  }

  /**
   * Deleta registro de um dia específico
   * @param {string} guildId 
   * @param {Date|string} [data] - Data a deletar (YYYY-MM-DD ou Date)
   */
  static resetarDia(guildId, data = null) {
    const dataFormatada = this.obterDataAtual(data);

    const stmt = db.prepare(`
      DELETE FROM pontos_registros
      WHERE guildId = ? AND data = ?
    `);

    stmt.run(guildId, dataFormatada);
    this.adicionarLog('SISTEMA', guildId, `🔄 Registros de ${dataFormatada} deletados`);
  }
}

// ===== CONFIG DATABASE CLASS =====
class ConfigDB {
  static obterConfig(guildId) {
    const stmt = db.prepare('SELECT * FROM config WHERE guildId = ?');
    return stmt.get(guildId);
  }

  static salvarConfig(guildId, canalPonto, mensagemId) {
    const stmt = db.prepare(`
      INSERT INTO config (guildId, canalPonto, mensagemId, ativo)
      VALUES (?, ?, ?, 1)
      ON CONFLICT(guildId) DO UPDATE SET
        canalPonto = excluded.canalPonto,
        mensagemId = excluded.mensagemId,
        ativo = 1
    `);

    stmt.run(guildId, canalPonto, mensagemId);
  }

  static desativar(guildId) {
    const stmt = db.prepare('UPDATE config SET ativo = 0 WHERE guildId = ?');
    stmt.run(guildId);
  }
}

// Inicializar ao carregar
inicializarBanco();

module.exports = {
  db,
  UserDB,
  ConfigDB,
  // ===== FUNÇÕES DE ONBOARD =====
  salvarConfigOnboard: onboardDB.salvarConfigOnboard,
  obterConfigOnboard: onboardDB.obterConfigOnboard,
  criarEtapaOnboard: onboardDB.criarEtapaOnboard,
  obterEtapasOnboard: onboardDB.obterEtapasOnboard,
  deletarEtapaOnboard: onboardDB.deletarEtapaOnboard,
  obterProgressoOnboard: onboardDB.obterProgressoOnboard,
  salvarProgressoOnboard: onboardDB.salvarProgressoOnboard,
  resetarProgressoOnboard: onboardDB.resetarProgressoOnboard,
  obterEstatisticasOnboard: onboardDB.obterEstatisticasOnboard
};