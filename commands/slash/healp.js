const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('📖 Mostra todos os comandos e funcionalidades do MALU'),

    async execute(interaction) {
        // ===== EMBED ÚNICO OTIMIZADO (MÁXIMO 25 CAMPOS) =====
        const embedCompleto = new EmbedBuilder()
            .setTitle('🤖 AJUDA - MALU (ASSISTENTE VIRTUAL)')
            .setDescription('Bem-vindo ao MALU! Aqui está o guia completo.')
            .setColor(0x0099FF)
            .setThumbnail(interaction.client.user.avatarURL())

            // ===== COMANDOS E BOTÕES =====
            .addFields(
                {
                    name: '⚡ SLASH COMMANDS (Use /)',
                    value: '🕐 **/config** - Configurar painel (Admin)\n🎨 **/embed** - Criar embed\n🏓 **/ping** - Latência\n🏆 **/rank** - Ranking\n🎤 **/transcribe** - Áudio (MP3, WAV...)\n📖 **/help** - Esta mensagem',
                    inline: false
                },
                {
                    name: '🎮 BOTÕES DO PAINEL',
                    value: '🟢 **ABRIR PONTO** - Inicia registro\n🔴 **FECHAR PONTO** - Finaliza dia\n⏸️ **PAUSAR** - Pausa (em dev)\n📋 **LISTA** - Usuários ativos\n📊 **FOLHA** - Excel mensal',
                    inline: false
                },

                // ===== FOLHA E ESTATÍSTICAS =====
                {
                    name: '📊 FOLHA DE PONTO',
                    value: '📥 **Como:** Clique no botão 📊 → Excel é gerado → Recebe por DM\n📋 **Conteúdo:** Data, entrada, saída, pausas, horas, resumo\n🎨 **Formatação:** Verde profissional, linhas alternadas, compatível Excel/Sheets',
                    inline: false
                },
                {
                    name: '📈 ESTATÍSTICAS',
                    value: '🏆 **Ranking:** Top 10 colaboradores, tempo real 🥇🥈🥉\n💰 **Pontos:** 1 ponto = 1 minuto (acumulativos)\n⏱️ **Horas:** Total trabalhado, desconta pausas',
                    inline: false
                },

                // ===== GUIA RÁPIDO =====
                {
                    name: '🚀 GUIA RÁPIDO (5 PASSOS)',
                    value: '1️⃣ Admin usa `/config` → Seleciona canal\n2️⃣ Clique 🟢 ABRIR PONTO\n3️⃣ Painel atualiza em tempo real\n4️⃣ Clique 🔴 FECHAR PONTO\n5️⃣ Clique 📊 FOLHA DE PONTO',
                    inline: false
                },

                // ===== FAQ COMPACTO =====
                {
                    name: '❓ DÚVIDAS COMUNS',
                    value: '**Posso abrir 2 pontos?** ❌ Máximo 1\n**Dados salvos?** ✅ Sim, permanente\n**Como pausar?** ⏸️ Botão PAUSAR\n**Ver ranking?** 📊 `/rank` ou 📋 LISTA\n**Transcrição?** 🎤 `/transcribe <arquivo>`\n**DM não chega?** 📬 Ative mensagens diretas',
                    inline: false
                },

                // ===== INFO =====
                {
                    name: 'ℹ️ INFORMAÇÕES',
                    value: '🤖 **MALU** v1.0.0 | 🔧 Discord.js v14 | 💾 SQLite3 | 🌐 AssemblyAI | 📜 MIT Open Source',
                    inline: false
                }
            )

            .setFooter({
                text: 'MALU © 2025 - Assistente Virtual para Discord',
                iconURL: interaction.client.user.avatarURL()
            })
            .setTimestamp();

        // ===== ENVIAR EMBED CORRIGIDO =====
        await interaction.reply({
            embeds: [embedCompleto],
            flags: require('discord.js').MessageFlags.Ephemeral
        });
    }
};
