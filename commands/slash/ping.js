const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Mostra latência do bot'),

    async execute(interaction) {
        const ping = interaction.client.ws.ping;
        const userName = interaction.user.displayName;

        const embed = new EmbedBuilder()
            .setTitle('🏓 Pong!')
            .setDescription(`Latência: **${ping}ms**`)
            .setColor(0x0099ff)
            .setFooter({ text: userName, iconURL: interaction.user.displayAvatarURL() });

        await interaction.reply({
            embeds: [embed],
            flags: MessageFlags.Ephemeral
        });
    }
};
