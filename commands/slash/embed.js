const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('embed')
        .setDescription('Cria um embed bonito')
        .addStringOption(option =>
            option
                .setName('titulo')
                .setDescription('Título do embed')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('descricao')
                .setDescription('Descrição')
                .setRequired(true)
        ),

    async execute(interaction) {
        // Pegar os valores digitados
        const titulo = interaction.options.getString('titulo');
        const descricao = interaction.options.getString('descricao');

        // Criar o embed
        const embed = new EmbedBuilder()
            .setTitle(titulo)
            .setDescription(descricao)
            .setColor(0x0099ff) // Azul(depois mudar para colocar paleta)
            .setAuthor({
                name: interaction.user.username,
                iconURL: interaction.user.displayAvatarURL()
            })
            .setTimestamp();

        // Enviar
        await interaction.reply({ embeds: [embed] });
    }
};
