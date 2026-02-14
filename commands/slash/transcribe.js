const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const ASSEMBLY_AI_KEY = process.env.ASSEMBLY_AI_KEY;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('transcribe')
        .setDescription('Transcreve um arquivo de áudio com identificação de falantes')
        .addAttachmentOption(option =>
            option
                .setName('audio')
                .setDescription('Arquivo de áudio (MP3, WAV, OGG, M4A)')
                .setRequired(true)
        )
        .addIntegerOption(option =>
            option
                .setName('speakers')
                .setDescription('Número esperado de falantes (opcional)')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(10)
        ),

    async execute(interaction) {
        await interaction.deferReply();

        try {
            const attachment = interaction.options.getAttachment('audio');
            const speakersExpected = interaction.options.getInteger('speakers');

            const audioMimes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/x-m4a'];
            const validExtensions = ['.mp3', '.wav', '.ogg', '.m4a', '.mp4'];

            // Pega a extensão do arquivo
            const fileExtension = path.extname(attachment.name).toLowerCase();

            // Valida MIME type OU extensão
            const hasValidMime = audioMimes.includes(attachment.contentType);
            const hasValidExtension = validExtensions.includes(fileExtension);

            if (!hasValidMime && !hasValidExtension) {
                return interaction.editReply(
                    '❌ Tipo de arquivo inválido. Use: MP3, WAV, OGG, M4A ou MP4'
                );
            }

            // Validar tamanho (máximo 1GB para AssemblyAI)
            if (attachment.size > 1000 * 1024 * 1024) {
                return interaction.editReply(
                    '❌ Arquivo muito grande! Máximo: 1GB'
                );
            }

            console.log(`📥 Iniciando transcrição de: ${attachment.name}`);

            const processingEmbed = new EmbedBuilder()
                .setTitle('🔄 Processando...')
                .setDescription(`Transcrevendo: **${attachment.name}**\n\nIsso pode levar alguns segundos.`)
                .setColor(0xFFA500);

            await interaction.editReply({ embeds: [processingEmbed] });

            // Baixar arquivo
            const response = await axios.get(attachment.url, {
                responseType: 'arraybuffer'
            });

            const tempDir = path.join(__dirname, '../../temp');
            if (!fs.existsSync(tempDir)) {
                fs.mkdirSync(tempDir, { recursive: true });
            }

            const filePath = path.join(tempDir, `audio_${Date.now()}.tmp`);
            fs.writeFileSync(filePath, response.data);

            console.log(`📤 Enviando para AssemblyAI...`);

            // Upload para AssemblyAI
            const uploadResponse = await axios.post(
                'https://api.assemblyai.com/v2/upload',
                fs.createReadStream(filePath),
                {
                    headers: {
                        'Authorization': ASSEMBLY_AI_KEY
                    }
                }
            );

            const audioUrl = uploadResponse.data.upload_url;

            console.log(`🔊 URL do áudio: ${audioUrl}`);

            // Requisitar transcrição COM SPEAKER DIARIZATION
            const transcriptBody = {
                audio_url: audioUrl,
                language_code: 'pt',
                speaker_labels: true // Habilita speaker diarization
            };

            // Se o usuário passou número de speakers, adiciona
            if (speakersExpected) {
                transcriptBody.speakers_expected = speakersExpected;
            }

            const transcribeResponse = await axios.post(
                'https://api.assemblyai.com/v2/transcript',
                transcriptBody,
                {
                    headers: { 'Authorization': ASSEMBLY_AI_KEY }
                }
            );

            const transcriptId = transcribeResponse.data.id;
            console.log(`✅ ID da transcrição: ${transcriptId}`);

            // Aguardar conclusão
            let isComplete = false;
            let attempt = 0;
            let utterances = [];

            while (!isComplete && attempt < 120) {
                await new Promise(resolve => setTimeout(resolve, 1000));

                const statusResponse = await axios.get(
                    `https://api.assemblyai.com/v2/transcript/${transcriptId}`,
                    { headers: { 'Authorization': ASSEMBLY_AI_KEY } }
                );

                const status = statusResponse.data.status;
                console.log(`⏳ Status: ${status} (tentativa ${attempt + 1}/120)`);

                if (status === 'completed') {
                    isComplete = true;
                    utterances = statusResponse.data.utterances || [];
                    console.log(`✅ Transcrição completa!`);
                } else if (status === 'error') {
                    fs.unlinkSync(filePath);
                    return interaction.editReply(
                        `❌ Erro na transcrição: ${statusResponse.data.error}`
                    );
                }

                attempt++;
            }

            fs.unlinkSync(filePath);

            if (!isComplete) {
                return interaction.editReply(
                    '❌ Timeout! Transcrição levou muito tempo. Tente novamente.'
                );
            }

            if (!utterances || utterances.length === 0) {
                return interaction.editReply(
                    '❌ Nenhum texto foi transcrito. Verifique o áudio.'
                );
            }

            // Formatar com speaker diarization
            let formattedText = '';
            utterances.forEach(utterance => {
                formattedText += `**${utterance.speaker}**: ${utterance.text}\n`;
            });

            const MAX_CHAT_CHARS = 1900;

            if (formattedText.length <= MAX_CHAT_CHARS) {
                // Cabe no chat
                const resultEmbed = new EmbedBuilder()
                    .setTitle('✅ Transcrição Concluída')
                    .setDescription(`**Arquivo:** ${attachment.name}\n**Falantes:** ${utterances[utterances.length - 1].speaker}`)
                    .setColor(0x00FF00)
                    .setTimestamp()
                    .setFooter({ text: 'Transcrição via AssemblyAI' });

                await interaction.editReply({
                    embeds: [resultEmbed],
                    content: `\`\`\`\n${formattedText}\n\`\`\``
                });
            } else {
                // Enviar como arquivo .txt
                const tempDir = path.join(__dirname, '../../temp');
                const txtFilePath = path.join(tempDir, `transcricao_${Date.now()}.txt`);

                fs.writeFileSync(txtFilePath, formattedText, 'utf8');

                const resultEmbed = new EmbedBuilder()
                    .setTitle('✅ Transcrição Concluída (Arquivo)')
                    .setDescription(`**Arquivo:** ${attachment.name}\nA transcrição é muito longa e foi enviada em um arquivo .txt.`)
                    .setColor(0x00FF00)
                    .setTimestamp()
                    .setFooter({ text: 'Transcrição via AssemblyAI' });

                const txtAttachment = new AttachmentBuilder(txtFilePath, {
                    name: `transcricao_${attachment.name}.txt`
                });

                await interaction.editReply({
                    embeds: [resultEmbed],
                    files: [txtAttachment]
                });

                // Remover arquivo após enviar (opcional)
                setTimeout(() => {
                    fs.unlink(txtFilePath, () => { });
                }, 60_000);
            }

            console.log(`✅ Transcrição enviada!`);

        } catch (error) {
            console.error('❌ Erro:', error.message);

            const errorMessage = error.response?.data?.error || error.message;
            await interaction.editReply({
                embeds: [
                    new EmbedBuilder()
                        .setTitle('❌ Erro na Transcrição')
                        .setDescription(`\`\`\`${errorMessage}\`\`\``)
                        .setColor(0xFF0000)
                ]
            });
        }
    }
};
