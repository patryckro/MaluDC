const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const db = require('../database/database');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction) {
        if (!interaction.isButton()) return;

        const { customId, user, member, guild } = interaction;

        // ===== INICIAR ONBOARD =====
        if (customId === 'onboard_iniciar') {
            const etapas = db.obterEtapasOnboard(guild.id);
            const progresso = db.obterProgressoOnboard(user.id, guild.id) || {
                usuarioId: user.id,
                guildId: guild.id,
                etapasCompletas: 0,
                concluido: false
            };

            // Criar painel do onboard
            const embedOnboard = new EmbedBuilder()
                .setTitle('🎯 ONBOARD - SEU PROGRESSO')
                .setDescription(`Completo: ${progresso.etapasCompletas}/${etapas.length} etapas`)
                .setColor(0x0099FF)
                .setThumbnail(user.avatarURL());

            // Mostrar próxima etapa
            const proximaEtapa = etapas[progresso.etapasCompletas];

            if (!proximaEtapa) {
                // Onboard completo
                embedOnboard.setTitle('✅ ONBOARD COMPLETO!')
                embedOnboard.setDescription('Parabéns! Você completou todas as etapas!');
                embedOnboard.setColor(0x00FF00);

                // Atribuir cargo
                const config = db.obterConfigOnboard(guild.id);
                const cargo = await guild.roles.fetch(config.cargoFinal);
                await member.roles.add(cargo);

                const botoes = new ActionRowBuilder();
                botoes.addComponents(
                    new ButtonBuilder()
                        .setCustomId('onboard_reiniciar')
                        .setLabel('🔄 Reiniciar')
                        .setStyle(ButtonStyle.Secondary)
                );

                return await interaction.reply({
                    embeds: [embedOnboard],
                    components: [botoes],
                    ephemeral: false
                });
            }

            // Exibir etapa atual
            embedOnboard.addFields({
                name: `📌 Etapa ${proximaEtapa.numero}`,
                value: `**${proximaEtapa.titulo}**\n\n${proximaEtapa.descricao}`
            });

            const botoes = new ActionRowBuilder();
            botoes.addComponents(
                new ButtonBuilder()
                    .setCustomId(`onboard_completar_${proximaEtapa.numero}`)
                    .setLabel('✅ Completar')
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId('onboard_voltar')
                    .setLabel('⬅️ Voltar')
                    .setStyle(ButtonStyle.Secondary)
            );

            await interaction.reply({
                embeds: [embedOnboard],
                components: [botoes],
                ephemeral: false
            });
        }

        // ===== COMPLETAR ETAPA =====
        else if (customId.startsWith('onboard_completar_')) {
            const numeroEtapa = parseInt(customId.split('_')[2]);
            const etapas = db.obterEtapasOnboard(guild.id);
            const etapaAtual = etapas.find(e => e.numero === numeroEtapa);

            // Atualizar progresso
            let progresso = db.obterProgressoOnboard(user.id, guild.id);
            progresso.etapasCompletas = numeroEtapa;
            db.salvarProgressoOnboard(user.id, guild.id, progresso);

            // Feedback visual
            const embedConcluido = new EmbedBuilder()
                .setTitle('✅ Etapa Concluída!')
                .setDescription(`${etapaAtual.recompensa || '🎉'}\n\nVocê avançou para a próxima etapa!`)
                .setColor(0x00FF00)
                .setTimestamp();

            const botoes = new ActionRowBuilder();
            botoes.addComponents(
                new ButtonBuilder()
                    .setCustomId('onboard_continuar')
                    .setLabel('➡️ Próxima Etapa')
                    .setStyle(ButtonStyle.Primary)
            );

            await interaction.reply({
                embeds: [embedConcluido],
                components: [botoes],
                ephemeral: true
            });
        }

        // ===== CONTINUAR ONBOARD =====
        else if (customId === 'onboard_continuar') {
            // Executar novamente o botão iniciar
            await interaction.client.emit('interactionCreate',
                Object.assign(interaction, { customId: 'onboard_iniciar' })
            );
        }

        // ===== REINICIAR ONBOARD =====
        else if (customId === 'onboard_reiniciar') {
            const progresso = {
                usuarioId: user.id,
                guildId: guild.id,
                etapasCompletas: 0,
                concluido: false
            };
            db.salvarProgressoOnboard(user.id, guild.id, progresso);

            await interaction.reply({
                content: '🔄 Onboard reiniciado!',
                ephemeral: true
            });
        }

        // ===== VOLTAR =====
        else if (customId === 'onboard_voltar') {
            let progresso = db.obterProgressoOnboard(user.id, guild.id);
            if (progresso.etapasCompletas > 0) {
                progresso.etapasCompletas--;
                db.salvarProgressoOnboard(user.id, guild.id, progresso);
            }

            await interaction.reply({
                content: '⬅️ Voltado para a etapa anterior!',
                ephemeral: true
            });
        }
    }
};
