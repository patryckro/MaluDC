const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { RelatorioDb, UserDB } = require('../../database/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('relatorio')
    .setDescription('Ver relatórios de pontos')
    .addSubcommand(subcommand =>
      subcommand
        .setName('mes')
        .setDescription('Ver relatório do mês atual')
        .addIntegerOption(option =>
          option
            .setName('mes')
            .setDescription('Número do mês (1-12, padrão: atual)')
            .setRequired(false)
            .setMinValue(1)
            .setMaxValue(12)
        )
        .addIntegerOption(option =>
          option
            .setName('ano')
            .setDescription('Ano (padrão: atual)')
            .setRequired(false)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('usuario')
        .setDescription('Ver relatório detalhado de um usuário')
        .addUserOption(option =>
          option
            .setName('usuario')
            .setDescription('Usuário para gerar relatório')
            .setRequired(true)
        )
    ),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const guildId = interaction.guild.id;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'mes') {
      const agora = new Date();
      const mes = interaction.options.getInteger('mes') || agora.getMonth() + 1;
      const ano = interaction.options.getInteger('ano') || agora.getFullYear();

      const relatorio = RelatorioDb.obterResumoMes(guildId, mes, ano);

      if (relatorio.length === 0) {
        return interaction.editReply({
          content: `📊 Não há dados para ${mes}/${ano}`
        });
      }

      let descricao = '';
      relatorio.forEach((item, index) => {
        const user = interaction.client.users.cache.get(item.userId);
        const nome = user ? user.username : 'Usuário Desconhecido';
        descricao += `${index + 1}. **${nome}**\n`;
        descricao += `   ⏰ ${item.total_horas?.toFixed(1) || 0}h trabalhadas\n`;
        descricao += `   💰 ${item.total_pontos || 0} pontos\n\n`;
      });

      const embed = new EmbedBuilder()
        .setTitle(`📊 Relatório - ${mes}/${ano}`)
        .setDescription(descricao || 'Sem dados')
        .setColor(0x3498DB)
        .setFooter({ text: `Total de ${relatorio.length} usuário(s)` })
        .setTimestamp();

      return interaction.editReply({ embeds: [embed] });
    }

    if (subcommand === 'usuario') {
      const usuario = interaction.options.getUser('usuario');
      const user = UserDB.obterOuCriar(usuario.id, guildId);

      const embed = new EmbedBuilder()
        .setTitle(`📊 Relatório de ${usuario.username}`)
        .setDescription('Estatísticas gerais')
        .addFields(
          { name: '💰 Total de Pontos', value: user.pontos.toString(), inline: true },
          { name: '⏰ Horas Ativas', value: `${user.horasAtivas}h`, inline: true },
          { name: '🏆 Posição', value: `#${UserDB.obterPosicao(usuario.id, guildId)}`, inline: true },
          { name: '📅 Membro desde', value: new Date(user.criadoEm).toLocaleDateString('pt-BR'), inline: false }
        )
        .setColor(0x3498DB)
        .setThumbnail(usuario.displayAvatarURL())
        .setTimestamp();

      return interaction.editReply({ embeds: [embed] });
    }
  }
};
