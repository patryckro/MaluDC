const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { UserDB } = require('../../database/database');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('rank')
        .setDescription('Ver o ranking de pontos do servidor'),

    async execute(interaction) {
        await interaction.deferReply();

        const guildId = interaction.guild.id;
        const ranking = UserDB.obterRanking(guildId, 10);

        if (ranking.length === 0) {
            return interaction.editReply({
                content: '📊 Nenhum usuário com pontos ainda!'
            });
        }

        let descricao = '';
        const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

        for (let i = 0; i < ranking.length; i++) {
            const user = await interaction.client.users.fetch(ranking[i].userId).catch(() => null);
            const nome = user ? user.username : 'Usuário Desconhecido';

            descricao += `${medals[i]} **${i + 1}.** ${nome} - **${ranking[i].pontos}** pontos\n`;
        }

        const embed = new EmbedBuilder()
            .setTitle('🏆 Ranking de Pontos')
            .setDescription(descricao)
            .setColor(0xFFD700)
            .setFooter({ text: `Servidor: ${interaction.guild.name}` })
            .setTimestamp();

        return interaction.editReply({
            embeds: [embed]
        });
    }
};
