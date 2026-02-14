const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    PermissionFlagsBits
} = require('discord.js');
const db = require('../../database/database');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('onboard-config')
        .setDescription('🎛️ Painel de configuração do onboard (Interface Gráfica)')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        await mostrarPainelPrincipal(interaction);
    }
};

/**
 * Mostra o painel principal de configuração
 */
async function mostrarPainelPrincipal(interaction) {
    const config = db.obterConfigOnboard(interaction.guildId);
    const etapas = db.obterEtapasOnboard(interaction.guildId);

    const embed = new EmbedBuilder()
        .setTitle('🎛️ PAINEL DE CONFIGURAÇÃO - ONBOARD')
        .setDescription('Gerencie o sistema de onboard do seu servidor de forma intuitiva')
        .setColor(0x9C27B0)
        .setThumbnail(interaction.guild.iconURL())
        .addFields(
            {
                name: '📍 Status da Configuração',
                value: config ? '✅ Configurado' : '❌ Não configurado',
                inline: true
            },
            {
                name: '📊 Etapas Criadas',
                value: `${etapas.length}/10 etapas`,
                inline: true
            },
            {
                name: '🔧 Opções Disponíveis',
                value: 'Use os botões abaixo para configurar',
                inline: false
            }
        )
        .setFooter({ text: 'Use os botões para navegar' })
        .setTimestamp();

    if (config) {
        const canal = await interaction.guild.channels.fetch(config.canalOnboard).catch(() => null);
        const cargo = await interaction.guild.roles.fetch(config.cargoFinal).catch(() => null);

        embed.addFields(
            {
                name: '📍 Canal Configurado',
                value: canal ? `<#${config.canalOnboard}>` : '❌ Canal não encontrado',
                inline: true
            },
            {
                name: '🎖️ Cargo Final',
                value: cargo ? `<@&${config.cargoFinal}>` : '❌ Cargo não encontrado',
                inline: true
            }
        );
    }

    const botoesLinha1 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('onboard_config_basica')
                .setLabel('⚙️ Configuração Básica')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('⚙️'),
            new ButtonBuilder()
                .setCustomId('onboard_gerenciar_etapas')
                .setLabel('📝 Gerenciar Etapas')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📝'),
            new ButtonBuilder()
                .setCustomId('onboard_visualizar_etapas')
                .setLabel('👁️ Visualizar')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('👁️')
        );

    const botoesLinha2 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('onboard_publicar_painel')
                .setLabel('🚀 Publicar Painel')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🚀')
                .setDisabled(!config),
            new ButtonBuilder()
                .setCustomId('onboard_estatisticas')
                .setLabel('📊 Estatísticas')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📊'),
            new ButtonBuilder()
                .setCustomId('onboard_resetar')
                .setLabel('🗑️ Resetar Tudo')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('🗑️')
        );

    await interaction.reply({
        embeds: [embed],
        components: [botoesLinha1, botoesLinha2],
        ephemeral: true
    });
}

/**
 * Configuração Básica (Canal + Cargo)
 */
async function abrirConfiguracaoBasica(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('modal_config_basica')
        .setTitle('⚙️ Configuração Básica do Onboard');

    const canalInput = new TextInputBuilder()
        .setCustomId('canal_id')
        .setLabel('ID do Canal (ou menção)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('#bem-vindo ou 1234567890')
        .setRequired(true);

    const cargoInput = new TextInputBuilder()
        .setCustomId('cargo_id')
        .setLabel('ID do Cargo (ou menção)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('@Colaborador ou 9876543210')
        .setRequired(true);

    modal.addComponents(
        new ActionRowBuilder().addComponents(canalInput),
        new ActionRowBuilder().addComponents(cargoInput)
    );

    await interaction.showModal(modal);
}

/**
 * Gerenciar Etapas
 */
async function abrirGerenciadorEtapas(interaction) {
    const etapas = db.obterEtapasOnboard(interaction.guildId);

    const embed = new EmbedBuilder()
        .setTitle('📝 GERENCIADOR DE ETAPAS')
        .setDescription('Escolha uma ação:')
        .setColor(0x0099FF)
        .addFields({
            name: '📊 Etapas Criadas',
            value: etapas.length > 0
                ? etapas.map(e => `${e.numero}️⃣ ${e.titulo}`).join('\n')
                : '❌ Nenhuma etapa criada',
            inline: false
        });

    const select = new StringSelectMenuBuilder()
        .setCustomId('onboard_acao_etapa')
        .setPlaceholder('Escolha uma ação')
        .addOptions(
            {
                label: '➕ Criar Nova Etapa',
                value: 'criar_etapa',
                emoji: '➕'
            },
            {
                label: '✏️ Editar Etapa',
                value: 'editar_etapa',
                emoji: '✏️',
                disabled: etapas.length === 0
            },
            {
                label: '🗑️ Deletar Etapa',
                value: 'deletar_etapa',
                emoji: '🗑️',
                disabled: etapas.length === 0
            },
            {
                label: '⬅️ Voltar',
                value: 'voltar',
                emoji: '⬅️'
            }
        );

    const row = new ActionRowBuilder().addComponents(select);

    await interaction.reply({
        embeds: [embed],
        components: [row],
        ephemeral: true
    });
}

/**
 * Modal para criar etapa
 */
function abrirModalCriarEtapa(interaction, etapas) {
    const proximoNumero = Math.min((Math.max(...etapas.map(e => e.numero), 0)) + 1, 10);

    const modal = new ModalBuilder()
        .setCustomId('modal_criar_etapa')
        .setTitle(`Criar Etapa ${proximoNumero}/10`);

    const tituloInput = new TextInputBuilder()
        .setCustomId('titulo_etapa')
        .setLabel('Título da Etapa')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Ex: Leia as Regras')
        .setMaxLength(100)
        .setRequired(true);

    const descricaoInput = new TextInputBuilder()
        .setCustomId('descricao_etapa')
        .setLabel('Descrição / Instruções')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Descreva o que o usuário deve fazer...')
        .setMaxLength(4000)
        .setRequired(true);

    const recompensaInput = new TextInputBuilder()
        .setCustomId('recompensa_etapa')
        .setLabel('Recompensa (emoji)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('🎉 ou 📖')
        .setMaxLength(50)
        .setRequired(false);

    modal.addComponents(
        new ActionRowBuilder().addComponents(tituloInput),
        new ActionRowBuilder().addComponents(descricaoInput),
        new ActionRowBuilder().addComponents(recompensaInput)
    );

    return modal;
}

/**
 * Visualizar Etapas em Cards
 */
async function visualizarEtapas(interaction) {
    const etapas = db.obterEtapasOnboard(interaction.guildId);

    if (etapas.length === 0) {
        return interaction.reply({
            content: '❌ Nenhuma etapa criada. Use o gerenciador para criar!',
            ephemeral: true
        });
    }

    const embeds = etapas.map(etapa => {
        return new EmbedBuilder()
            .setTitle(`${etapa.numero}️⃣ ${etapa.titulo}`)
            .setDescription(etapa.descricao)
            .addFields({
                name: '🎉 Recompensa',
                value: etapa.recompensa || 'Nenhuma',
                inline: false
            })
            .setColor(0x0099FF)
            .setFooter({ text: `Etapa ${etapa.numero}/${etapas.length}` });
    });

    await interaction.reply({
        embeds: embeds.slice(0, 10), // Discord limite de 10 embeds
        ephemeral: true
    });
}

/**
 * Publicar Painel no Canal
 */
async function publicarPainel(interaction) {
    const config = db.obterConfigOnboard(interaction.guildId);
    const etapas = db.obterEtapasOnboard(interaction.guildId);

    if (!config || etapas.length === 0) {
        return interaction.reply({
            content: '❌ Configure o onboard e crie etapas antes de publicar!',
            ephemeral: true
        });
    }

    try {
        const canal = await interaction.guild.channels.fetch(config.canalOnboard);

        const embedPainel = new EmbedBuilder()
            .setTitle('🚀 ONBOARD - BEM-VINDO!')
            .setDescription(`Complete todas as **${etapas.length} etapas** para ganhar acesso total ao servidor!`)
            .setColor(0x0099FF)
            .setThumbnail(interaction.guild.iconURL());

        etapas.forEach(etapa => {
            embedPainel.addFields({
                name: `${etapa.numero}️⃣ ${etapa.titulo}`,
                value: `${etapa.recompensa || '✅'} Clique abaixo para começar`,
                inline: false
            });
        });

        const botaoIniciar = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('onboard_iniciar')
                    .setLabel('🎯 Iniciar Onboard')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🎯')
            );

        await canal.send({ embeds: [embedPainel], components: [botaoIniciar] });

        const embedConfirm = new EmbedBuilder()
            .setTitle('✅ Painel Publicado!')
            .setDescription(`Painel publicado com sucesso em <#${config.canalOnboard}>`)
            .setColor(0x00FF00);

        await interaction.reply({
            embeds: [embedConfirm],
            ephemeral: true
        });
    } catch (error) {
        console.error('Erro ao publicar painel:', error);
        await interaction.reply({
            content: '❌ Erro ao publicar painel. Verifique permissões.',
            ephemeral: true
        });
    }
}

/**
 * Mostrar Estatísticas
 */
async function mostrarEstatisticas(interaction) {
    const stats = db.obterEstatisticasOnboard(interaction.guildId);
    const etapas = db.obterEtapasOnboard(interaction.guildId);

    const percentualConclusao = stats && stats.totalUsuarios > 0
        ? ((stats.concluidos / stats.totalUsuarios) * 100).toFixed(1)
        : 0;

    const embed = new EmbedBuilder()
        .setTitle('📊 ESTATÍSTICAS DO ONBOARD')
        .setColor(0x51CF66)
        .addFields(
            {
                name: '👥 Total de Usuários',
                value: stats?.totalUsuarios || '0',
                inline: true
            },
            {
                name: '✅ Onboards Concluídos',
                value: `${stats?.concluidos || 0} (${percentualConclusao}%)`,
                inline: true
            },
            {
                name: '📊 Média de Etapas',
                value: stats?.mediaEtapas ? stats.mediaEtapas.toFixed(1) : '0',
                inline: true
            },
            {
                name: '📝 Total de Etapas',
                value: `${etapas.length}/10`,
                inline: true
            }
        )
        .setTimestamp();

    // Barra de progresso visual
    const progresso = stats?.totalUsuarios ? Math.round((stats.concluidos / stats.totalUsuarios) * 20) : 0;
    const barra = '█'.repeat(progresso) + '░'.repeat(20 - progresso);

    embed.addFields({
        name: '📈 Taxa de Conclusão',
        value: `\`${barra}\` ${percentualConclusao}%`,
        inline: false
    });

    await interaction.reply({
        embeds: [embed],
        ephemeral: true
    });
}

/**
 * Resetar Tudo
 */
async function confirmarResetar(interaction) {
    const embed = new EmbedBuilder()
        .setTitle('⚠️ CONFIRMAR RESET')
        .setDescription('Tem certeza? Esta ação é irreversível!')
        .setColor(0xFF6B6B)
        .addFields({
            name: '🗑️ Será deletado:',
            value: '• Todas as etapas\n• Progresso de todos os usuários\n• Configurações do onboard'
        });

    const botoes = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('confirmar_reset')
                .setLabel('✅ Sim, Resetar')
                .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
                .setCustomId('cancelar_reset')
                .setLabel('❌ Cancelar')
                .setStyle(ButtonStyle.Secondary)
        );

    await interaction.reply({
        embeds: [embed],
        components: [botoes],
        ephemeral: true
    });
}

module.exports = {
    mostrarPainelPrincipal,
    abrirConfiguracaoBasica,
    abrirGerenciadorEtapas,
    abrirModalCriarEtapa,
    visualizarEtapas,
    publicarPainel,
    mostrarEstatisticas,
    confirmarResetar
};
