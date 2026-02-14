const { SlashCommandBuilder, EmbedBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { UserDB } = require('../../database/database');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('admin-reverter-checkout')
        .setDescription('Reverte o checkout de um usuário')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário que fez checkout errado')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('data')
                .setDescription('Data (YYYY-MM-DD) ou deixe em branco para hoje')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        // Verificar se é admin (redundante com setDefaultMemberPermissions, mas seguro)
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({
                content: '❌ Apenas admins podem reverter checkout',
                flags: MessageFlags.Ephemeral
            });
        }

        const usuario = interaction.options.getUser('usuario');
        const data = interaction.options.getString('data') || null;

        // Validar formato de data se fornecido
        if (data && !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
            return interaction.reply({
                content: '❌ Formato de data inválido. Use YYYY-MM-DD (ex: 2025-12-28)',
                flags: MessageFlags.Ephemeral
            });
        }

        const resultado = UserDB.revertarCheckOut(usuario.id, interaction.guild.id, data);

        if (!resultado.sucesso) {
            return interaction.reply({
                content: `❌ ${resultado.erro}`,
                flags: MessageFlags.Ephemeral
            });
        }

        const embed = new EmbedBuilder()
            .setTitle('🔄 CHECKOUT REVERTIDO')
            .setDescription(`Checkout de ${usuario.username} foi desfeito`)
            .addFields(
                {
                    name: '👤 Usuário',
                    value: `<@${usuario.id}>`,
                    inline: true
                },
                {
                    name: '📅 Data',
                    value: resultado.data,
                    inline: true
                },
                {
                    name: '🕐 Hora que tinha feito',
                    value: resultado.horaSaidaAnterior,
                    inline: true
                },
                {
                    name: '⏱️ Tempo registrado',
                    value: resultado.tempoTrabalhadoAnterior,
                    inline: true
                },
                {
                    name: '✅ Status',
                    value: 'Usuário pode continuar trabalhando',
                    inline: false
                }
            )
            .setColor(0x0099FF)
            .setTimestamp();

        return interaction.reply({
            embeds: [embed],
            flags: MessageFlags.Ephemeral
        });
    }
};