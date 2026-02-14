// ===== FUNÇÕES DE BANCO PARA ONBOARD =====
// Adicione estas funções ao arquivo database.js existente

/**
 * Salvar configuração do onboard
 */
function salvarConfigOnboard(guildId, config) {
    const db = require('./database').getDB();
    
    const stmt = db.prepare(`
        INSERT OR REPLACE INTO onboard_config 
        (guildId, canalOnboard, cargoFinal, ativo) 
        VALUES (?, ?, ?, ?)
    `);
    
    stmt.run(
        guildId,
        config.canalOnboard,
        config.cargoFinal,
        config.ativo ? 1 : 0
    );
}

/**
 * Obter configuração do onboard
 */
function obterConfigOnboard(guildId) {
    const db = require('./database').getDB();
    
    const stmt = db.prepare(`
        SELECT * FROM onboard_config WHERE guildId = ?
    `);
    
    return stmt.get(guildId);
}

/**
 * Criar etapa do onboard
 */
function criarEtapaOnboard(guildId, numero, titulo, descricao, recompensa = '') {
    const db = require('./database').getDB();
    
    const stmt = db.prepare(`
        INSERT OR REPLACE INTO onboard_etapas 
        (guildId, numero, titulo, descricao, recompensa) 
        VALUES (?, ?, ?, ?, ?)
    `);
    
    stmt.run(guildId, numero, titulo, descricao, recompensa);
}

/**
 * Obter todas as etapas do onboard
 */
function obterEtapasOnboard(guildId) {
    const db = require('./database').getDB();
    
    const stmt = db.prepare(`
        SELECT * FROM onboard_etapas 
        WHERE guildId = ? 
        ORDER BY numero ASC
    `);
    
    return stmt.all(guildId);
}

/**
 * Deletar etapa do onboard
 */
function deletarEtapaOnboard(guildId, numero) {
    const db = require('./database').getDB();
    
    const stmt = db.prepare(`
        DELETE FROM onboard_etapas 
        WHERE guildId = ? AND numero = ?
    `);
    
    stmt.run(guildId, numero);
}

/**
 * Obter progresso do usuário no onboard
 */
function obterProgressoOnboard(usuarioId, guildId) {
    const db = require('./database').getDB();
    
    const stmt = db.prepare(`
        SELECT * FROM onboard_progresso 
        WHERE usuarioId = ? AND guildId = ?
    `);
    
    return stmt.get(usuarioId, guildId);
}

/**
 * Salvar progresso do usuário
 */
function salvarProgressoOnboard(usuarioId, guildId, progresso) {
    const db = require('./database').getDB();
    
    const stmt = db.prepare(`
        INSERT OR REPLACE INTO onboard_progresso 
        (usuarioId, guildId, etapasCompletas, concluido, atualizadoEm) 
        VALUES (?, ?, ?, ?, ?)
    `);
    
    stmt.run(
        usuarioId,
        guildId,
        progresso.etapasCompletas,
        progresso.concluido ? 1 : 0,
        new Date().toISOString()
    );
}

/**
 * Resetar progresso de um usuário
 */
function resetarProgressoOnboard(usuarioId, guildId) {
    const db = require('./database').getDB();
    
    const stmt = db.prepare(`
        DELETE FROM onboard_progresso 
        WHERE usuarioId = ? AND guildId = ?
    `);
    
    stmt.run(usuarioId, guildId);
}

/**
 * Obter estatísticas do onboard
 */
function obterEstatisticasOnboard(guildId) {
    const db = require('./database').getDB();
    
    const stmt = db.prepare(`
        SELECT 
            COUNT(*) as totalUsuarios,
            SUM(CASE WHEN concluido = 1 THEN 1 ELSE 0 END) as concluidos,
            AVG(etapasCompletas) as mediaEtapas
        FROM onboard_progresso 
        WHERE guildId = ?
    `);
    
    return stmt.get(guildId);
}

// ===== SCHEMA DO BANCO DE DADOS =====
// Adicione estas tabelas ao initDatabase()

const schemaOnboard = `
-- Configuração de onboard por servidor
CREATE TABLE IF NOT EXISTS onboard_config (
    guildId TEXT PRIMARY KEY,
    canalOnboard TEXT NOT NULL,
    cargoFinal TEXT NOT NULL,
    ativo INTEGER DEFAULT 1,
    criadoEm DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Etapas do onboard
CREATE TABLE IF NOT EXISTS onboard_etapas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guildId TEXT NOT NULL,
    numero INTEGER NOT NULL,
    titulo TEXT NOT NULL,
    descricao TEXT NOT NULL,
    recompensa TEXT,
    criadoEm DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(guildId, numero)
);

-- Progresso de cada usuário
CREATE TABLE IF NOT EXISTS onboard_progresso (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    usuarioId TEXT NOT NULL,
    guildId TEXT NOT NULL,
    etapasCompletas INTEGER DEFAULT 0,
    concluido INTEGER DEFAULT 0,
    atualizadoEm DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(usuarioId, guildId)
);
`;

module.exports = {
    salvarConfigOnboard,
    obterConfigOnboard,
    criarEtapaOnboard,
    obterEtapasOnboard,
    deletarEtapaOnboard,
    obterProgressoOnboard,
    salvarProgressoOnboard,
    resetarProgressoOnboard,
    obterEstatisticasOnboard,
    schemaOnboard
};
