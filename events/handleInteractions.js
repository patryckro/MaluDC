const { Events, MessageFlags, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType } = require('discord.js');
const { UserDB, ConfigDB } = require('../database/database');

async function atualizarEmbedPersistente(interaction, userId, guildId) {
    const registro = UserDB.obterRegistoDia(userId, guildId);

    let statusTexto = 'Não iniciado';
    let cor = 0x51CF66;
    let horaEntrada = '-';
    let tempoCorredo = '-';
    let pausasInfo = '-';

    if (registro && registro.horaEntrada) {
        const dataEntrada = new Date(registro.horaEntrada);
        horaEntrada = dataEntrada.toLocaleTimeString('pt-BR');

        if (registro.statusAberto === 1) {
            statusTexto = 'EM ANDAMENTO';
            cor = 0x51CF66;

            // Calcula tempo correndo agora
            const agora = Date.now();
            const tempoTotal = agora - registro.horaEntrada;
            const tempoDecorrido = tempoTotal - registro.totalPausas;
            const horas = Math.floor(tempoDecorrido / 1000 / 60 / 60);
            const minutos = Math.floor((tempoDecorrido / 1000 / 60) % 60);
            const segundos = Math.floor((tempoDecorrido / 1000) % 60);
            tempoCorredo = `${horas.toString().padStart(2, '0')}:${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;
        } else if (registro.horaSaida) {
            statusTexto = 'FINALIZADO';
            cor = 0x6C5CE7;

            const horas = Math.floor(registro.tempoLiquido / 1000 / 60 / 60);
            const minutos = Math.floor((registro.tempoLiquido / 1000 / 60) % 60);
            tempoCorredo = `${horas}h ${minutos}m`;
        }

        // Informações de pausas
        if (registro.pausas && registro.pausas.length > 0) {
            pausasInfo = `${registro.pausas.length} pausa(s) - ${Math.floor(registro.totalPausas / 1000 / 60)}min`;
        } else {
            pausasInfo = 'Sem pausas';
        }
    }

    const embed = new EmbedBuilder()
        .setTitle('CONTROLE DE PONTO')
        .setDescription('Olá! Para abrir ou fechar o seu ponto, clique nos botões abaixo.')
        .setImage('https://i.imgur.com/Jg3As5P.gif')
        .setColor(cor)
        .setFooter({ text: `${interaction.guild.name}` });

    const botoes = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('btn_abrir_ponto')
                .setLabel('ABRIR PONTO')
                .setStyle(ButtonStyle.Success)
                .setEmoji('⏰'),
            new ButtonBuilder()
                .setCustomId('btn_pausar_ponto')
                .setLabel('PAUSAR')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('⏸️'),
            new ButtonBuilder()
                .setCustomId('btn_retomar_ponto')
                .setLabel('RETOMAR')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('▶️'),
            new ButtonBuilder()
                .setCustomId('btn_fechar_ponto')
                .setLabel('FECHAR PONTO')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('❌')
        );

    const botoes2 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('btn_listar_usuarios')
                .setLabel('ESPELHO DIÁRIO')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📋'),
            new ButtonBuilder()
                .setCustomId('btn_folha_ponto_mensal')
                .setLabel('ESPELHO MENSAL')
                .setEmoji('📊')
                .setStyle(ButtonStyle.Primary)
        );

    return { embeds: [embed], components: [botoes, botoes2] };
}

async function handleSelectMenuPonto(interaction) {
    if (interaction.customId === 'select_canal_ponto') {
        const canalSelecionado = interaction.values[0];
        const guildId = interaction.guild.id;

        try {
            const canal = interaction.guild.channels.cache.get(canalSelecionado);

            if (!canal) {
                const embedErro = new EmbedBuilder()
                    .setTitle('⚠️ ERRO')
                    .setDescription('Canal não encontrado!')
                    .setColor(0xFF6B6B);

                return interaction.reply({
                    embeds: [embedErro],
                    flags: MessageFlags.Ephemeral
                });
            }

            if (!canal.permissionsFor(interaction.guild.members.me).has('SendMessages')) {
                const embedErro = new EmbedBuilder()
                    .setTitle('⚠️ ERRO DE PERMISSÕES')
                    .setDescription(`Não tenho permissão para enviar mensagens em <#${canalSelecionado}>!`)
                    .setColor(0xFF6B6B);

                return interaction.reply({
                    embeds: [embedErro],
                    flags: MessageFlags.Ephemeral
                });
            }

            const embedPainel = new EmbedBuilder()
                .setTitle('CONTROLE DE PONTO')
                .setDescription('Olá! Para abrir ou fechar o seu ponto, clique nos botões abaixo.')
                .setImage('https://i.imgur.com/Jg3As5P.gif')
                .setColor(0xFF6B6B)
                .setFooter({ text: `${interaction.guild.name}` });

            const botoes = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('btn_abrir_ponto')
                        .setLabel('ABRIR PONTO')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('⏰'),
                    new ButtonBuilder()
                        .setCustomId('btn_pausar_ponto')
                        .setLabel('PAUSAR')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('⏸️'),
                    new ButtonBuilder()
                        .setCustomId('btn_retomar_ponto')
                        .setLabel('RETOMAR')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('▶️'),
                    new ButtonBuilder()
                        .setCustomId('btn_fechar_ponto')
                        .setLabel('FECHAR PONTO')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('❌')
                );

            const botoes2 = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('btn_listar_usuarios')
                        .setLabel('ESPELHO DIÁRIO')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('📋'),
                    new ButtonBuilder()
                        .setCustomId('btn_folha_ponto_mensal')
                        .setLabel('ESPELHO MENSAL')
                        .setEmoji('📊')
                        .setStyle(ButtonStyle.Primary)
                );

            const config = ConfigDB.obterConfig(guildId);
            if (config && config.mensagemId) {
                try {
                    const msgAntiga = await canal.messages.fetch(config.mensagemId);
                    await msgAntiga.delete();
                } catch (e) {
                    // Mensagem já não existe
                }
            }

            const mensagem = await canal.send({
                embeds: [embedPainel],
                components: [botoes, botoes2]
            });

            ConfigDB.salvarConfig(guildId, canalSelecionado, mensagem.id);

            const embedSucesso = new EmbedBuilder()
                .setTitle('✅ PAINEL CRIADO COM SUCESSO')
                .setDescription(`Painel criado em <#${canalSelecionado}>!`)
                .setColor(0x51CF66)
                .addFields(
                    { name: '📌 Canal', value: `<#${canalSelecionado}>`, inline: true },
                    { name: '💬 Status', value: '✅ Ativo', inline: true }
                )
                .setFooter({ text: 'O painel está pronto para uso!' });

            await interaction.reply({
                embeds: [embedSucesso],
                flags: MessageFlags.Ephemeral
            });

        } catch (erro) {
            console.error('Erro ao criar painel:', erro);

            const embedErro = new EmbedBuilder()
                .setTitle('⚠️ ERRO')
                .setDescription(`Erro ao criar painel: ${erro.message}`)
                .setColor(0xFF6B6B);

            return interaction.reply({
                embeds: [embedErro],
                flags: MessageFlags.Ephemeral
            });
        }
    }
}

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction) {
        // ===== SLASH COMMANDS =====
        if (interaction.isCommand()) {
            const command = interaction.client.commands.get(interaction.commandName);

            if (!command) {
                console.error(`❌ Comando não encontrado: ${interaction.commandName}`);
                return;
            }

            try {
                await command.execute(interaction);
            } catch (error) {
                console.error('❌ Erro ao executar comando:', error);

                try {
                    if (interaction.replied) {
                        await interaction.followUp({
                            content: '❌ Erro ao executar comando!',
                            flags: MessageFlags.Ephemeral
                        });
                    } else if (interaction.deferred) {
                        await interaction.editReply({
                            content: '❌ Erro ao executar comando!'
                        });
                    } else {
                        await interaction.reply({
                            content: '❌ Erro ao executar comando!',
                            flags: MessageFlags.Ephemeral
                        });
                    }
                } catch (replyError) {
                    console.error('❌ Erro ao enviar resposta de erro:', replyError);
                }
            }
        }

        // ===== SELECT MENUS =====
        if (interaction.isStringSelectMenu()) {
            await handleSelectMenuPonto(interaction);
        }

        // ===== BUTTONS =====
        if (interaction.isButton()) {
            const userId = interaction.user.id;
            const guildId = interaction.guild.id;

            // CHECK-IN
            if (interaction.customId === 'btn_abrir_ponto') {
                const resultado = UserDB.checkIn(userId, guildId);

                if (!resultado.sucesso) {
                    const embedErro = new EmbedBuilder()
                        .setTitle('⚠️ AVISO')
                        .setDescription(resultado.erro)
                        .setColor(0xFF6B6B);

                    return interaction.reply({
                        embeds: [embedErro],
                        flags: MessageFlags.Ephemeral
                    });
                }

                const embedSucesso = new EmbedBuilder()
                    .setTitle('📥 CHECK-IN REALIZADO')
                    .setDescription(`Entrada registrada às ${resultado.horario}`)
                    .setColor(0x51CF66)
                    .setFooter({ text: 'Bom trabalho! 💪' });

                const atualizacao = await atualizarEmbedPersistente(interaction, userId, guildId);

                try {
                    const config = ConfigDB.obterConfig(guildId);
                    if (config && config.mensagemId) {
                        const canal = interaction.guild.channels.cache.get(config.canalPonto);
                        if (canal) {
                            const msg = await canal.messages.fetch(config.mensagemId);
                            await msg.edit(atualizacao);
                        }
                    }
                } catch (e) {
                    console.error('Erro ao atualizar painel:', e);
                }

                return interaction.reply({
                    embeds: [embedSucesso],
                    flags: MessageFlags.Ephemeral
                });
            }

            // PAUSAR
            if (interaction.customId === 'btn_pausar_ponto') {
                const resultado = UserDB.iniciarPausa(userId, guildId);

                if (!resultado.sucesso) {
                    const embedErro = new EmbedBuilder()
                        .setTitle('⚠️ AVISO')
                        .setDescription(resultado.erro)
                        .setColor(0xFF6B6B);

                    return interaction.reply({
                        embeds: [embedErro],
                        flags: MessageFlags.Ephemeral
                    });
                }

                const embedSucesso = new EmbedBuilder()
                    .setTitle('⏸️ PAUSA INICIADA')
                    .setDescription(`Pausa iniciada às ${resultado.horario}`)
                    .setColor(0xFFA500);

                const atualizacao = await atualizarEmbedPersistente(interaction, userId, guildId);

                try {
                    const config = ConfigDB.obterConfig(guildId);
                    if (config && config.mensagemId) {
                        const canal = interaction.guild.channels.cache.get(config.canalPonto);
                        if (canal) {
                            const msg = await canal.messages.fetch(config.mensagemId);
                            await msg.edit(atualizacao);
                        }
                    }
                } catch (e) {
                    console.error('Erro ao atualizar painel:', e);
                }

                return interaction.reply({
                    embeds: [embedSucesso],
                    flags: MessageFlags.Ephemeral
                });
            }

            // RETOMAR
            if (interaction.customId === 'btn_retomar_ponto') {
                const resultado = UserDB.retornarDaPausa(userId, guildId);

                if (!resultado.sucesso) {
                    const embedErro = new EmbedBuilder()
                        .setTitle('⚠️ AVISO')
                        .setDescription(resultado.erro)
                        .setColor(0xFF6B6B);

                    return interaction.reply({
                        embeds: [embedErro],
                        flags: MessageFlags.Ephemeral
                    });
                }

                const embedSucesso = new EmbedBuilder()
                    .setTitle('▶️ PAUSA RETOMADA')
                    .setDescription(`Pausa retomada às ${resultado.horario} (${resultado.duracao}min)`)
                    .setColor(0x0099FF);

                const atualizacao = await atualizarEmbedPersistente(interaction, userId, guildId);

                try {
                    const config = ConfigDB.obterConfig(guildId);
                    if (config && config.mensagemId) {
                        const canal = interaction.guild.channels.cache.get(config.canalPonto);
                        if (canal) {
                            const msg = await canal.messages.fetch(config.mensagemId);
                            await msg.edit(atualizacao);
                        }
                    }
                } catch (e) {
                    console.error('Erro ao atualizar painel:', e);
                }

                return interaction.reply({
                    embeds: [embedSucesso],
                    flags: MessageFlags.Ephemeral
                });
            }

            // CHECK-OUT
            if (interaction.customId === 'btn_fechar_ponto') {
                const resultado = UserDB.checkOut(userId, guildId);

                if (!resultado.sucesso) {
                    const embedErro = new EmbedBuilder()
                        .setTitle('⚠️ AVISO')
                        .setDescription(resultado.erro)
                        .setColor(0xFF6B6B);

                    return interaction.reply({
                        embeds: [embedErro],
                        flags: MessageFlags.Ephemeral
                    });
                }

                const embedSucesso = new EmbedBuilder()
                    .setTitle('📤 CHECK-OUT REALIZADO')
                    .setColor(0x51CF66)
                    .addFields(
                        { name: '🕐 Saída', value: resultado.horario, inline: true },
                        { name: '⏱️ Tempo Líquido', value: `${resultado.horas}h ${resultado.minutos}m`, inline: true },
                        { name: '🎉', value: 'Até amanhã!', inline: true }
                    )
                    .setFooter({ text: 'Excelente trabalho!' });

                const atualizacao = await atualizarEmbedPersistente(interaction, userId, guildId);

                try {
                    const config = ConfigDB.obterConfig(guildId);
                    if (config && config.mensagemId) {
                        const canal = interaction.guild.channels.cache.get(config.canalPonto);
                        if (canal) {
                            const msg = await canal.messages.fetch(config.mensagemId);
                            await msg.edit(atualizacao);
                        }
                    }
                } catch (e) {
                    console.error('Erro ao atualizar painel:', e);
                }

                return interaction.reply({
                    embeds: [embedSucesso],
                    flags: MessageFlags.Ephemeral
                });
            }

            // ESPELHO DE PONTO
            if (interaction.customId === 'btn_listar_usuarios') {
                const userId = interaction.user.id;
                const guildId = interaction.guild.id;

                // Obtém registro do dia do usuário
                const registro = UserDB.obterRegistoDia(userId, guildId);

                // Se não tem ponto do dia
                if (!registro || registro.horaEntrada === null) {

                    const embedSemPonto = new EmbedBuilder()
                        .setTitle('📋 ESPELHO DE PONTO')
                        .setDescription('Você não possui check-in registrado hoje.')
                        .setColor(0xFF6B6B);

                    return interaction.reply({
                        embeds: [embedSemPonto],
                        flags: MessageFlags.Ephemeral
                    });
                }

                // Formata as horas
                const horaEntrada = new Date(registro.horaEntrada).toLocaleTimeString('pt-BR');
                const horaSaida = registro.horaSaida
                    ? new Date(registro.horaSaida).toLocaleTimeString('pt-BR')
                    : '⏳ Ainda em horário';

                // Calcula pausas em minutos
                const pausasMinutos = registro.totalPausas
                    ? Math.floor(registro.totalPausas / 1000 / 60)
                    : 0;

                // Formata tempo trabalhado
                let tempoTrabalhado = '⏳ Calculando...';
                if (registro.tempoLiquido > 0) {
                    const horas = Math.floor(registro.tempoLiquido / 1000 / 60 / 60);
                    const minutos = Math.floor((registro.tempoLiquido / 1000 / 60) % 60);
                    tempoTrabalhado = `${horas}h ${minutos}m`;
                }

                const embed = new EmbedBuilder()
                    .setTitle('📋 ESPELHO DE PONTO')
                    .setDescription(`Seu ponto do dia ${registro.data}`)
                    .addFields(
                        {
                            name: '🕐 Hora de Entrada',
                            value: horaEntrada,
                            inline: true
                        },
                        {
                            name: '🕑 Hora de Saída',
                            value: horaSaida,
                            inline: true
                        },
                        {
                            name: '\u200B',
                            value: '\u200B',
                            inline: true
                        },
                        {
                            name: '⏸️ Período de Descanso',
                            value: `${pausasMinutos} minutos`,
                            inline: true
                        },
                        {
                            name: '⏱️ Período Trabalhado',
                            value: tempoTrabalhado,
                            inline: true
                        },
                        {
                            name: '\u200B',
                            value: '\u200B',
                            inline: true
                        },
                        {
                            name: '📊 Status',
                            value: registro.statusAberto === 1
                                ? '🟢 Em andamento'
                                : '🔴 Encerrado',
                            inline: false
                        }
                    )
                    .setColor(registro.statusAberto === 1 ? 0x27AE60 : 0x6C5CE7)
                    .setFooter({
                        text: `Solicitado em ${new Date().toLocaleString('pt-BR')}`,
                        iconURL: interaction.user.avatarURL()
                    })
                    .setTimestamp();

                return interaction.user.send({
                    embeds: [embed]
                })
                    .then(() => {
                        interaction.reply({
                            content: '✅ Folha de ponto enviada para sua DM!',
                            flags: MessageFlags.Ephemeral
                        });
                    })
                    .catch((error) => {
                        console.error('Erro ao enviar DM:', error);
                        interaction.reply({
                            content: '❌ Erro ao enviar DM. Verifique suas permissões de privacidade!',
                            flags: MessageFlags.Ephemeral
                        });
                    });;
            }

            // FOLHA DE PONTO MENSAL
            const ExcelJS = require('exceljs');
            const fs = require('fs');
            const path = require('path');

            if (interaction.customId === 'btn_folha_ponto_mensal') {
                const userId = interaction.user.id;
                const guildId = interaction.guild.id;

                // Obtém mês e ano atual
                const agora = new Date();
                const mes = agora.getMonth() + 1;
                const ano = agora.getFullYear();

                try {
                    // Obtém relatório mensal
                    const relatorio = UserDB.obterRelatorioMensal(userId, guildId, mes, ano);

                    if (!relatorio || relatorio.length === 0) {
                        const embedVazio = new EmbedBuilder()
                            .setTitle('📊 FOLHA DE PONTO MENSAL')
                            .setDescription(`Nenhum registro de ponto para **${mes.toString().padStart(2, '0')}/${ano}**`)
                            .setColor(0xFF6B6B);

                        return interaction.reply({
                            embeds: [embedVazio],
                            flags: MessageFlags.Ephemeral
                        });
                    }

                    // Calcula totais
                    let totalHoras = 0;
                    let totalMinutos = 0;
                    let diasTrabalhados = 0;

                    for (const dia of relatorio) {
                        if (dia.horaEntrada !== null) {
                            diasTrabalhados++;
                            totalHoras += dia.horas;
                            totalMinutos += dia.minutos;
                        }
                    }

                    totalHoras += Math.floor(totalMinutos / 60);
                    totalMinutos = totalMinutos % 60;

                    // Cria arquivo Excel
                    const workbook = new ExcelJS.Workbook();
                    const worksheet = workbook.addWorksheet(`Ponto ${mes}-${ano}`);

                    // Configuração da planilha
                    worksheet.columns = [
                        { header: 'Data', key: 'data', width: 15, alignment: { horizontal: 'center' } },
                        { header: 'Entrada', key: 'entrada', width: 12, alignment: { horizontal: 'center' } },
                        { header: 'Saída', key: 'saida', width: 12, alignment: { horizontal: 'center' } },
                        { header: 'Pausas', key: 'pausas', width: 12, alignment: { horizontal: 'center' } },
                        { header: 'Trabalhado', key: 'trabalhado', width: 15, alignment: { horizontal: 'center' } }
                    ];

                    // Estilo do cabeçalho
                    worksheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } };
                    worksheet.getRow(1).fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FF2ECC71' }
                    };
                    worksheet.getRow(1).alignment = { horizontal: 'center', vertical: 'center' };

                    // Adiciona dados
                    let linhaAtual = 2;
                    for (const dia of relatorio) {
                        const data = dia.data;

                        if (dia.horaEntrada === null) {
                            worksheet.getRow(linhaAtual).values = {
                                data: data,
                                entrada: '-',
                                saida: '-',
                                pausas: '-',
                                trabalhado: '-'
                            };

                            // Cor de fundo para dias sem ponto
                            worksheet.getRow(linhaAtual).fill = {
                                type: 'pattern',
                                pattern: 'solid',
                                fgColor: { argb: 'FFECF0F1' }
                            };
                        } else {
                            const entrada = new Date(dia.horaEntrada).toLocaleTimeString('pt-BR', {
                                hour: '2-digit',
                                minute: '2-digit'
                            });

                            const saida = dia.horaSaida
                                ? new Date(dia.horaSaida).toLocaleTimeString('pt-BR', {
                                    hour: '2-digit',
                                    minute: '2-digit'
                                })
                                : '⏳';

                            const pausas = dia.totalPausas ? Math.floor(dia.totalPausas / 1000 / 60) : 0;

                            worksheet.getRow(linhaAtual).values = {
                                data: data,
                                entrada: entrada,
                                saida: saida,
                                pausas: pausas > 0 ? `${pausas}min` : 'Nenhuma',
                                trabalhado: `${dia.horas}h${dia.minutos}m`
                            };

                            // Cor alternada para melhor leitura
                            if (Math.ceil(new Date(dia.data).getDate() / 7) % 2 === 0) {
                                worksheet.getRow(linhaAtual).fill = {
                                    type: 'pattern',
                                    pattern: 'solid',
                                    fgColor: { argb: 'FFF8F9FA' }
                                };
                            }
                        }

                        linhaAtual++;
                    }

                    // Adiciona resumo
                    linhaAtual += 2;
                    const resumoRow = linhaAtual;

                    worksheet.getRow(resumoRow).values = {
                        data: 'RESUMO DO MÊS',
                        entrada: '',
                        saida: '',
                        pausas: '',
                        trabalhado: ''
                    };
                    worksheet.getRow(resumoRow).font = { bold: true, size: 11 };
                    worksheet.getRow(resumoRow).fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FF3498DB' }
                    };

                    linhaAtual++;
                    worksheet.getRow(linhaAtual).values = {
                        data: `Dias Trabalhados: ${diasTrabalhados}`,
                        entrada: `Horas Totais: ${totalHoras}h ${totalMinutos}m`,
                        saida: '',
                        pausas: '',
                        trabalhado: ''
                    };

                    // Salva o arquivo
                    const nomeArquivo = `Folha_Ponto_${mes.toString().padStart(2, '0')}_${ano}_${interaction.user.displayName}.xlsx`;
                    const caminhoArquivo = path.join(__dirname, '..', 'temp', nomeArquivo);

                    // Cria pasta temp se não existir
                    if (!fs.existsSync(path.join(__dirname, '..', 'temp'))) {
                        fs.mkdirSync(path.join(__dirname, '..', 'temp'), { recursive: true });
                    }

                    await workbook.xlsx.writeFile(caminhoArquivo);

                    // Envia por DM
                    await interaction.user.send({
                        content: `📊 **Folha de Ponto** - ${mes.toString().padStart(2, '0')}/${ano}`,
                        files: [caminhoArquivo]
                    });

                    // Deleta arquivo após enviar
                    setTimeout(() => {
                        fs.unlinkSync(caminhoArquivo);
                    }, 5000);

                    // Resposta ao usuário
                    const embedSucesso = new EmbedBuilder()
                        .setTitle('✅ SUCESSO')
                        .setDescription('Sua folha de ponto foi enviada para a DM!')
                        .setColor(0x27AE60)
                        .addFields({
                            name: 'ℹ️ Arquivo',
                            value: `Planilha Excel - ${mes.toString().padStart(2, '0')}/${ano}`,
                            inline: false
                        });

                    interaction.reply({
                        embeds: [embedSucesso],
                        flags: MessageFlags.Ephemeral
                    });

                } catch (error) {
                    console.error('Erro ao gerar folha de ponto:', error);

                    const embedErro = new EmbedBuilder()
                        .setTitle('❌ ERRO NA GERAÇÃO')
                        .setDescription('Ocorreu um erro ao gerar sua folha de ponto')
                        .setColor(0xFF6B6B);

                    interaction.reply({
                        embeds: [embedErro],
                        flags: MessageFlags.Ephemeral
                    });
                }
            }
        }
    }
};
