const { SlashCommandBuilder, EmbedBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { UserDB } = require('../../database/database');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('admin')
    .setDescription('Comandos administrativos de pontos')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('adicionar')
        .setDescription('Adicionar pontos a um usuário')
        .addUserOption(option =>
          option
            .setName('usuario')
            .setDescription('Usuário que receberá pontos')
            .setRequired(true)
        )
        .addIntegerOption(option =>
          option
            .setName('quantidade')
            .setDescription('Quantidade de pontos')
            .setRequired(true)
            .setMinValue(1)
        )
        .addStringOption(option =>
          option
            .setName('motivo')
            .setDescription('Motivo da adição')
            .setRequired(false)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('remover')
        .setDescription('Remover pontos de um usuário')
        .addUserOption(option =>
          option
            .setName('usuario')
            .setDescription('Usuário que perderá pontos')
            .setRequired(true)
        )
        .addIntegerOption(option =>
          option
            .setName('quantidade')
            .setDescription('Quantidade de pontos')
            .setRequired(true)
            .setMinValue(1)
        )
        .addStringOption(option =>
          option
            .setName('motivo')
            .setDescription('Motivo da remoção')
            .setRequired(false)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('resetar')
        .setDescription('Resetar pontos de todos os usuários do servidor')
    ),

  async execute(interaction) {
    const guildId = interaction.guild.id;
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'adicionar') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const usuario = interaction.options.getUser('usuario');
      const quantidade = interaction.options.getInteger('quantidade');
      const motivo = interaction.options.getString('motivo') || 'Admin';

      const novosPontos = UserDB.adicionarPontos(usuario.id, guildId, quantidade, motivo);

      const embed = new EmbedBuilder()
        .setTitle('✅ PONTOS ADICIONADOS')
        .setDescription(`Foram adicionados **${quantidade}** pontos a ${usuario.username}`)
        .addFields(
          { name: '👤 Usuário', value: usuario.username, inline: true },
          { name: '💰 Quantos', value: `+${quantidade}`, inline: true },
          { name: '📊 Total', value: novosPontos.toString(), inline: true },
          { name: '📝 Motivo', value: motivo, inline: false }
        )
        .setColor(0x51CF66)
        .setTimestamp();

      return interaction.editReply({ embeds: [embed] });
    }

    if (subcommand === 'remover') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const usuario = interaction.options.getUser('usuario');
      const quantidade = interaction.options.getInteger('quantidade');
      const motivo = interaction.options.getString('motivo') || 'Admin';

      const novosPontos = UserDB.removerPontos(usuario.id, guildId, quantidade, motivo);

      const embed = new EmbedBuilder()
        .setTitle('⚠️ PONTOS REMOVIDOS')
        .setDescription(`Foram removidos **${quantidade}** pontos de ${usuario.username}`)
        .addFields(
          { name: '👤 Usuário', value: usuario.username, inline: true },
          { name: '💰 Quantos', value: `-${quantidade}`, inline: true },
          { name: '📊 Total', value: novosPontos.toString(), inline: true },
          { name: '📝 Motivo', value: motivo, inline: false }
        )
        .setColor(0xFF6B6B)
        .setTimestamp();

      return interaction.editReply({ embeds: [embed] });
    }

    if (subcommand === 'resetar') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const embed = new EmbedBuilder()
        .setTitle('⚠️ CONFIRMAÇÃO')
        .setDescription('Tem certeza que deseja **resetar todos os pontos** do servidor?\n\nEsta ação **não pode ser desfeita**!')
        .setColor(0xFF6B6B);

      // Aqui você pode adicionar botões de confirmação se quiser
      UserDB.resetarPontos(guildId);

      const embedSucesso = new EmbedBuilder()
        .setTitle('✅ PONTOS RESETADOS')
        .setDescription('Todos os pontos do servidor foram zerados.')
        .setColor(0x51CF66)
        .setTimestamp();

      return interaction.editReply({ embeds: [embedSucesso] });
    }
  }
};
