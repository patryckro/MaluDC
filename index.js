require('dotenv').config();
const { Client, GatewayIntentBits, Collection, Events, MessageFlags } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { db, UserDB, ConfigDB } = require('./database/database');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ]
});

// ===== ADICIONAR BANCO DE DADOS AO CLIENT =====
client.db = db;
client.UserDB = UserDB;
client.ConfigDB = ConfigDB;
client.commands = new Collection();

// ===== CARREGAR COMANDOS SLASH =====
const slashCommandsPath = path.join(__dirname, 'commands', 'slash');
const slashCommandFiles = fs.readdirSync(slashCommandsPath)
    .filter(file => file.endsWith('.js'));

console.log(`\n📁 Procurando comandos em: ${slashCommandsPath}\n`);

for (const file of slashCommandFiles) {
    const filePath = path.join(slashCommandsPath, file);
    const command = require(filePath);

    console.log(`📄 ${file}:`);

    if (!command.data) {
        console.error(`  ❌ ERRO: Sem propriedade "data"`);
        continue;
    }

    if (!command.data.name) {
        console.error(`  ❌ ERRO: "data.name" é undefined`);
        continue;
    }

    if (!command.execute) {
        console.error(`  ❌ ERRO: Sem função "execute"`);
        continue;
    }

    client.commands.set(command.data.name, command);
    console.log(`  ✅ OK - Comando: ${command.data.name}\n`);
}

// ===== CARREGAR EVENTOS =====
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath)
    .filter(file => file.endsWith('.js'));

console.log(`📁 Procurando eventos em: ${eventsPath}\n`);

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);

    console.log(`📄 ${file}:`);

    if (!event.name) {
        console.error(`  ❌ ERRO: Sem propriedade "name"`);
        continue;
    }

    if (!event.execute) {
        console.error(`  ❌ ERRO: Sem função "execute"`);
        continue;
    }

    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
        console.log(`  ✅ OK - Evento (uma vez): ${event.name}\n`);
    } else {
        client.on(event.name, (...args) => event.execute(...args));
        console.log(`  ✅ OK - Evento: ${event.name}\n`);
    }
}

// ===== BOT ONLINE =====
client.once(Events.ClientReady, async () => {
    console.log(`\n✅ Bot online como: ${client.user.tag}\n`);

    const commands = Array.from(client.commands.values())
        .map(cmd => cmd.data.toJSON());

    const GUILD_ID = process.env.GUILD_ID;

    if (GUILD_ID) {
        try {
            const guild = await client.guilds.fetch(GUILD_ID);
            await guild.commands.set(commands);
            console.log(`✅ Comandos registrados na guilda: ${guild.name}\n`);
        } catch (error) {
            console.error('❌ Erro ao registrar comandos na guilda:', error);
        }
    } else {
        try {
            await client.application.commands.set(commands);
            console.log('✅ Comandos registrados GLOBALMENTE (pode levar 1 hora)\n');
        } catch (error) {
            console.error('❌ Erro ao registrar comandos globalmente:', error);
        }
    }
});

// ===== CONECTAR AO DISCORD =====
client.login(process.env.TOKEN);
