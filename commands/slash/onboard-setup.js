const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const db = require('../../database/database');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('onboard-setup')
        .setDescription('⚙️ Configure o sistema de onboard do servidor')
        .addRoleOption(option =>
            option
                .setName('cargo-final')
                .setDescription('Cargo a ser atribuído após completar onboard')
                .setRequired(true)
        )
        .addChannelOption(option =>
            option
                .setName('canal-onboard')
                .setDescription('Canal onde o onboard será exibido')
                .setRequired(true)
        ),

    async execute(interaction) {
        // Validar permissões
        if (!interaction.member.permissions.has('ADMINISTRATOR')) {
            return interaction.reply({
                content: '❌ Apenas administradores podem configurar o onboard!',
                ephemeral: true
            });
        }

        const cargoFinal = interaction.options.getRole('cargo-final');
        const canalOnboard = interaction.options.getChannel('canal-onboard');

        // Salvar configuração
        try {
            db.salvarConfigOnboard(interaction.guildId, {
                canalOnboard: canalOnboard.id,
                cargoFinal: cargoFinal.id,
                ativo: true
            });

            const embed = new EmbedBuilder()
                .setTitle('✅ Onboard Configurado')
                .setDescription('Sistema de onboard foi configurado com sucesso!')
                .addFields(
                    { name: '📍 Canal', value: `<#${canalOnboard.id}>`, inline: true },
                    { name: '🎖️ Cargo Final', value: `<@&${cargoFinal.id}>`, inline: true },
                    { name: '📝 Próximo Passo', value: 'Use `/onboard-editor` para criar etapas do onboard' }
                )
                .setColor(0x00FF00)
                .setTimestamp();

            await interaction.reply({ embeds: [embed], ephemeral: true });
        } catch (error) {
            console.error('Erro ao configurar onboard:', error);
            await interaction.reply({
                content: '❌ Erro ao configurar onboard!',
                ephemeral: true
            });
        }
    }
};
