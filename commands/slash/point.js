const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags
} = require('discord.js');
const { UserDB } = require('../../database/database');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ponto')
        .setDescription('Abre o painel de controle de ponto'),

    async execute(interaction) {
        const userId = interaction.user.id;
        const guildId = interaction.guild.id;
        const user = UserDB.obterOuCriar(userId, guildId);

        // Determinar status
        let statusAberto = false;
        let tempoDecorrido = '';
        let statusEmoji = '❌';
        let cor = 0xFF6B6B;

        if (user.tempoAberto > 0) {
            statusAberto = true;
            const agora = Date.now();
            const tempo = agora - user.tempoAberto;
            const horas = Math.floor(tempo / 1000 / 60 / 60);
            const minutos = Math.floor((tempo / 1000 / 60) % 60);
            const segundos = Math.floor((tempo / 1000) % 60);
            tempoDecorrido = `${horas.toString().padStart(2, '0')}:${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
            statusEmoji = '✅';
            cor = 0x51CF66;
        }

        // Embed principal
        const embed = new EmbedBuilder()
            .setTitle('⏰ CONTROLE DE PONTO')
            .setColor(cor)
            .addFields(
                {
                    name: `${statusEmoji} Status`,
                    value: statusAberto ? `**PONTO ABERTO**\n⏱️ ${tempoDecorrido}` : '**PONTO FECHADO**',
                    inline: false
                },
                {
                    name: '💰 Total de Pontos',
                    value: `\`\`${user.pontos}\`\``,
                    inline: true
                },
                {
                    name: '⏰ Horas Ativas',
                    value: `\`\`${user.horasAtivas}h\`\``,
                    inline: true
                },
            )
            // .setThumbnail(interaction.guild.iconURL({ size: 512 }))
            .setFooter({
                text: `${interaction.guild.name} • ${interaction.user.username}`,
                iconURL: interaction.guild.iconURL()
            })
            .setTimestamp();

        // Botões
        const botoes = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('btn_abrir_ponto')
                    .setLabel('ABRIR PONTO')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('🟢')
                    .setDisabled(statusAberto),
                new ButtonBuilder()
                    .setCustomId('btn_pausar_ponto')
                    .setLabel('PAUSAR')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⏸️')
                    .setDisabled(!statusAberto),
                new ButtonBuilder()
                    .setCustomId('btn_fechar_ponto')
                    .setLabel('FECHAR PONTO')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('🔴')
                    .setDisabled(!statusAberto),
                new ButtonBuilder()
                    .setCustomId('btn_listar_usuarios')
                    .setLabel('LISTA')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('📋')
            );

        await interaction.reply({
            embeds: [embed],
            components: [botoes]
        });
    }
};
