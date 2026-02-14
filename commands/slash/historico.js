const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { UserDB } = require('../../database/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('historico')
    .setDescription('Ver seu histórico de pontos (últimas 20 ações)')
    .addUserOption(option =>
      option
        .setName('usuario')
        .setDescription('Usuário para ver o histórico (padrão: você)')
        .setRequired(false)
    ),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const targetUser = interaction.options.getUser('usuario') || interaction.user;
    const guildId = interaction.guild.id;

    const logs = UserDB.obterLogs(targetUser.id, guildId, 20);

    if (logs.length === 0) {
      return interaction.editReply({
        content: `📋 ${targetUser.username} não tem histórico de ações ainda!`
      });
    }

    let descricao = '';
    logs.forEach((log, index) => {
      const data = new Date(log.dataHora).toLocaleDateString('pt-BR');
      const hora = new Date(log.dataHora).toLocaleTimeString('pt-BR');
      descricao += `**${index + 1}.** ${log.acao}\n`;
      descricao += `   📅 ${data} às ${hora}\n`;
      if (log.pontos) {
        descricao += `   💰 Pontos: ${log.pontos > 0 ? '+' : ''}${log.pontos}\n\n`;
      } else {
        descricao += '\n';
      }
    });

    const embed = new EmbedBuilder()
      .setTitle(`📜 Histórico de ${targetUser.username}`)
      .setDescription(descricao)
      .setColor(0x9B59B6)
      .setThumbnail(targetUser.displayAvatarURL())
      .setFooter({ text: `Total de ${logs.length} ações` })
      .setTimestamp();

    return interaction.editReply({ embeds: [embed] });
  }
};
