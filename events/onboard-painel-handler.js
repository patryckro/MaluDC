const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const db = require('../database/database');
const painelFuncs = require('../commands/slash/onboard-painel');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction) {
        if (!interaction.isButton() && !interaction.isStringSelectMenu() && !interaction.isModalSubmit()) return;

        const { customId, user, member, guild } = interaction;

        // ===== PAINEL PRINCIPAL =====
        if (customId === 'onboard_config_basica') {
            await painelFuncs.abrirConfiguracaoBasica(interaction);
        }

        else if (customId === 'onboard_gerenciar_etapas') {
            await painelFuncs.abrirGerenciadorEtapas(interaction);
        }

        else if (customId === 'onboard_visualizar_etapas') {
            await painelFuncs.visualizarEtapas(interaction);
        }

        else if (customId === 'onboard_publicar_painel') {
            await painelFuncs.publicarPainel(interaction);
        }

        else if (customId === 'onboard_estatisticas') {
            await painelFuncs.mostrarEstatisticas(interaction);
        }

        else if (customId === 'onboard_resetar') {
            await painelFuncs.confirmarResetar(interaction);
        }

        // ===== CONFIRMAÇÕES =====
        else if (customId === 'confirmar_reset') {
            // Deletar tudo
            const etapas = db.obterEtapasOnboard(guild.id);
            etapas.forEach(e => db.deletarEtapaOnboard(guild.id, e.numero));

            const embed = new EmbedBuilder()
                .setTitle('✅ Reset Concluído')
                .setDescription('Todas as configurações foram resetadas')
                .setColor(0x00FF00);

            await interaction.reply({ embeds: [embed], ephemeral: true });
        }

        else if (customId === 'cancelar_reset') {
            await interaction.reply({
                content: '❌ Reset cancelado',
                ephemeral: true
            });
        }

        // ===== SELECT MENU DE AÇÕES =====
        else if (customId === 'onboard_acao_etapa') {
            const acao = interaction.values[0];

            if (acao === 'criar_etapa') {
                const etapas = db.obterEtapasOnboard(guild.id);
                if (etapas.length >= 10) {
                    return interaction.reply({
                        content: '❌ Máximo de 10 etapas atingido!',
                        ephemeral: true
                    });
                }
                const modal = painelFuncs.abrirModalCriarEtapa(interaction, etapas);
                await interaction.showModal(modal);
            }

            else if (acao === 'editar_etapa') {
                const etapas = db.obterEtapasOnboard(guild.id);
                const select = new ActionRowBuilder()
                    .addComponents(
                        new (require('discord.js')).StringSelectMenuBuilder()
                            .setCustomId('onboard_selecionar_etapa_edit')
                            .setPlaceholder('Selecione a etapa')
                            .addOptions(
                                etapas.map(e => ({
                                    label: `${e.numero}. ${e.titulo}`,
                                    value: `${e.numero}`,
                                    emoji: `${e.numero}️⃣`
                                }))
                            )
                    );

                await interaction.reply({
                    content: 'Escolha a etapa para editar:',
                    components: [select],
                    ephemeral: true
                });
            }

            else if (acao === 'deletar_etapa') {
                const etapas = db.obterEtapasOnboard(guild.id);
                const select = new ActionRowBuilder()
                    .addComponents(
                        new (require('discord.js')).StringSelectMenuBuilder()
                            .setCustomId('onboard_selecionar_etapa_del')
                            .setPlaceholder('Selecione a etapa')
                            .addOptions(
                                etapas.map(e => ({
                                    label: `${e.numero}. ${e.titulo}`,
                                    value: `${e.numero}`,
                                    emoji: `${e.numero}️⃣`
                                }))
                            )
                    );

                await interaction.reply({
                    content: 'Escolha a etapa para deletar:',
                    components: [select],
                    ephemeral: true
                });
            }

            else if (acao === 'voltar') {
                await painelFuncs.mostrarPainelPrincipal(interaction);
            }
        }

        // ===== SELECIONAR ETAPA PARA EDITAR =====
        else if (customId === 'onboard_selecionar_etapa_edit') {
            const numeroEtapa = parseInt(interaction.values[0]);
            const etapas = db.obterEtapasOnboard(guild.id);
            const etapa = etapas.find(e => e.numero === numeroEtapa);

            if (!etapa) {
                return interaction.reply({
                    content: '❌ Etapa não encontrada',
                    ephemeral: true
                });
            }

            const modal = new (require('discord.js')).ModalBuilder()
                .setCustomId(`modal_editar_etapa_${numeroEtapa}`)
                .setTitle(`Editar Etapa ${numeroEtapa}`);

            const tituloInput = new (require('discord.js')).TextInputBuilder()
                .setCustomId('titulo_etapa')
                .setLabel('Título da Etapa')
                .setStyle((require('discord.js')).TextInputStyle.Short)
                .setValue(etapa.titulo)
                .setMaxLength(100)
                .setRequired(true);

            const descricaoInput = new (require('discord.js')).TextInputBuilder()
                .setCustomId('descricao_etapa')
                .setLabel('Descrição / Instruções')
                .setStyle((require('discord.js')).TextInputStyle.Paragraph)
                .setValue(etapa.descricao)
                .setMaxLength(4000)
                .setRequired(true);

            const recompensaInput = new (require('discord.js')).TextInputBuilder()
                .setCustomId('recompensa_etapa')
                .setLabel('Recompensa (emoji)')
                .setStyle((require('discord.js')).TextInputStyle.Short)
                .setValue(etapa.recompensa || '')
                .setMaxLength(50)
                .setRequired(false);

            modal.addComponents(
                new ActionRowBuilder().addComponents(tituloInput),
                new ActionRowBuilder().addComponents(descricaoInput),
                new ActionRowBuilder().addComponents(recompensaInput)
            );

            await interaction.showModal(modal);
        }

        // ===== SELECIONAR ETAPA PARA DELETAR =====
        else if (customId === 'onboard_selecionar_etapa_del') {
            const numeroEtapa = parseInt(interaction.values[0]);

            const embedConfirm = new EmbedBuilder()
                .setTitle(`⚠️ Deletar Etapa ${numeroEtapa}?`)
                .setDescription('Esta ação não pode ser desfeita')
                .setColor(0xFF6B6B);

            const botoes = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`confirmar_deletar_${numeroEtapa}`)
                        .setLabel('✅ Deletar')
                        .setStyle(ButtonStyle.Danger),
                    new ButtonBuilder()
                        .setCustomId('cancelar_deletar')
                        .setLabel('❌ Cancelar')
                        .setStyle(ButtonStyle.Secondary)
                );

            await interaction.reply({
                embeds: [embedConfirm],
                components: [botoes],
                ephemeral: true
            });
        }

        else if (customId.startsWith('confirmar_deletar_')) {
            const numeroEtapa = parseInt(customId.split('_')[2]);
            db.deletarEtapaOnboard(guild.id, numeroEtapa);

            const embed = new EmbedBuilder()
                .setTitle('✅ Etapa Deletada')
                .setDescription(`Etapa ${numeroEtapa} foi removida`)
                .setColor(0x00FF00);

            await interaction.reply({ embeds: [embed], ephemeral: true });
        }

        else if (customId === 'cancelar_deletar') {
            await interaction.reply({
                content: '❌ Deleção cancelada',
                ephemeral: true
            });
        }

        // ===== MODAL: CONFIGURAÇÃO BÁSICA =====
        else if (customId === 'modal_config_basica') {
            const canalInput = interaction.fields.getTextInputValue('canal_id');
            const cargoInput = interaction.fields.getTextInputValue('cargo_id');

            try {
                // Extrair IDs
                let canalId = canalInput.replace(/[<#>]/g, '');
                let cargoId = cargoInput.replace(/[<@&>]/g, '');

                // Validar
                const canal = await guild.channels.fetch(canalId);
                const cargo = await guild.roles.fetch(cargoId);

                if (!canal || !cargo) {
                    return interaction.reply({
                        content: '❌ Canal ou cargo não encontrado',
                        ephemeral: true
                    });
                }

                // Salvar
                db.salvarConfigOnboard(guild.id, {
                    canalOnboard: canalId,
                    cargoFinal: cargoId,
                    ativo: true
                });

                const embed = new EmbedBuilder()
                    .setTitle('✅ Configuração Salva!')
                    .setDescription('Onboard foi configurado com sucesso')
                    .addFields(
                        { name: '📍 Canal', value: `<#${canalId}>`, inline: true },
                        { name: '🎖️ Cargo', value: `<@&${cargoId}>`, inline: true }
                    )
                    .setColor(0x00FF00);

                await interaction.reply({ embeds: [embed], ephemeral: true });
            } catch (error) {
                console.error('Erro ao salvar config:', error);
                await interaction.reply({
                    content: '❌ Erro ao salvar. Verifique os IDs',
                    ephemeral: true
                });
            }
        }

        // ===== MODAL: CRIAR ETAPA =====
        else if (customId === 'modal_criar_etapa') {
            const titulo = interaction.fields.getTextInputValue('titulo_etapa');
            const descricao = interaction.fields.getTextInputValue('descricao_etapa');
            const recompensa = interaction.fields.getTextInputValue('recompensa_etapa') || '✅';

            const etapas = db.obterEtapasOnboard(guild.id);
            const proximoNumero = Math.min((Math.max(...etapas.map(e => e.numero), 0)) + 1, 10);

            db.criarEtapaOnboard(guild.id, proximoNumero, titulo, descricao, recompensa);

            const embed = new EmbedBuilder()
                .setTitle('✅ Etapa Criada!')
                .setDescription(`Etapa ${proximoNumero} adicionada com sucesso`)
                .addFields(
                    { name: 'Título', value: titulo, inline: false },
                    { name: 'Recompensa', value: recompensa, inline: true }
                )
                .setColor(0x00FF00);

            await interaction.reply({ embeds: [embed], ephemeral: true });
        }

        // ===== MODAL: EDITAR ETAPA =====
        else if (customId.startsWith('modal_editar_etapa_')) {
            const numeroEtapa = parseInt(customId.split('_')[3]);
            const titulo = interaction.fields.getTextInputValue('titulo_etapa');
            const descricao = interaction.fields.getTextInputValue('descricao_etapa');
            const recompensa = interaction.fields.getTextInputValue('recompensa_etapa') || '✅';

            db.criarEtapaOnboard(guild.id, numeroEtapa, titulo, descricao, recompensa);

            const embed = new EmbedBuilder()
                .setTitle('✅ Etapa Atualizada!')
                .setDescription(`Etapa ${numeroEtapa} foi atualizada`)
                .addFields(
                    { name: 'Título', value: titulo, inline: false },
                    { name: 'Recompensa', value: recompensa, inline: true }
                )
                .setColor(0x00FF00);

            await interaction.reply({ embeds: [embed], ephemeral: true });
        }
    }
};
