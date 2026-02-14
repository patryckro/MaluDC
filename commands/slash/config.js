const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    MessageFlags,
    PermissionFlagsBits,
    ChannelType
} = require('discord.js');
const { ConfigDB } = require('../../database/database');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('config')
        .setDescription('Configurar o sistema de ponto')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const guildId = interaction.guild.id;

        // ===== OBTER CANAIS DE TEXTO =====
        const canaisDeTexto = interaction.guild.channels.cache
            .filter(canal => canal.type === ChannelType.GuildText)
            .toJSON()
            .slice(0, 25);

        if (canaisDeTexto.length === 0) {
            const embedErro = new EmbedBuilder()
                .setTitle('⚠️ ERRO')
                .setDescription('Nenhum canal de texto encontrado no servidor!')
                .setColor(0xFF6B6B);

            return interaction.reply({
                embeds: [embedErro],
                flags: MessageFlags.Ephemeral
            });
        }

        // ===== CRIAR OPÇÕES DO SELECT MENU =====
        const opcoes = canaisDeTexto.map(canal =>
            new StringSelectMenuOptionBuilder()
                .setLabel(canal.name)
                .setValue(canal.id)
                .setDescription(`Canal: #${canal.name}`)
                .setEmoji('📌')
        );

        // ===== CRIAR SELECT MENU =====
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('select_canal_ponto')
            .setPlaceholder('Escolha o canal para o painel de ponto')
            .addOptions(opcoes);

        const row = new ActionRowBuilder()
            .addComponents(selectMenu);

        // ===== CRIAR EMBED =====
        const embed = new EmbedBuilder()
            .setTitle('⚙️ CONFIGURAR PAINEL DE PONTO')
            .setDescription('Selecione o canal onde o painel de ponto será colocado')
            .setColor(0x0099FF)
            .addFields({
                name: '📌 Canais Disponíveis',
                value: `Total: ${canaisDeTexto.length} canal(is)`,
                inline: false
            })
            .setFooter({ text: interaction.guild.name });

        await interaction.reply({
            embeds: [embed],
            components: [row],
            flags: MessageFlags.Ephemeral
        });
    }
};