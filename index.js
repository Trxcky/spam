process.env.DISCORDJS_SELF_NO_VOICE = 'true'; 
const { Client, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { Client: SelfClient } = require('discord.js-selfbot-v13');
require('dotenv').config();

const client = new Client({ 
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] 
});

// Aktif spam işlemlerini tutmak için
const aktifSpamlar = new Map();

async function spamBaslat(token, guildId, channelId, mesaj) {
    const self = new SelfClient({ checkUpdate: false });

    self.on('ready', async () => {
        console.log(`🚀 ${self.user.tag} mesaj gönderimine başladı.`);
        
        const interval = setInterval(async () => {
            try {
                const channel = await self.channels.fetch(channelId);
                if (channel) {
                    await channel.send(mesaj);
                }
            } catch (err) {
                console.log(`❌ Mesaj atılamadı (Hız sınırına takılmış olabilir): ${err.message}`);
                // Eğer kanal bulunamazsa veya ban yerse durdur
                if (err.message.includes("Unknown Channel") || err.message.includes("Missing Permissions")) {
                    clearInterval(interval);
                    self.destroy();
                }
            }
        }, 2000); // 2 saniyede bir mesaj atar (En güvenli hız)

        aktifSpamlar.set(token, interval);
    });

    self.login(token).catch(() => console.log("🚫 Geçersiz Token!"));
}

client.once('ready', () => console.log(`${client.user.tag} Aktif! .spam yazarak başlat.`));

client.on('messageCreate', async (m) => {
    if (m.author.bot || !m.content.startsWith('.spam')) return;

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('spam_kur_btn').setLabel('Spam Kurulumu').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('spam_durdur_btn').setLabel('Hepsini Durdur').setStyle(ButtonStyle.Secondary)
    );

    await m.reply({ content: "**Mesaj Gönderim Sistemi (Spammer)**", components: [row] });
});

client.on('interactionCreate', async (i) => {
    if (i.isButton()) {
        if (i.customId === 'spam_kur_btn') {
            const modal = new ModalBuilder().setCustomId('spam_modal').setTitle('Spam Bilgileri');
            modal.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('tok').setLabel("Hesap Tokeni").setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('sid').setLabel("Sunucu ID").setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('kid').setLabel("Kanal ID").setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('msg').setLabel("Yazılacak Mesaj").setStyle(TextInputStyle.Paragraph).setRequired(true))
            );
            await i.showModal(modal);
        }
        
        if (i.customId === 'spam_durdur_btn') {
            aktifSpamlar.forEach((val) => clearInterval(val));
            aktifSpamlar.clear();
            await i.reply({ content: "🛑 Tüm aktif gönderimler durduruldu.", ephemeral: true });
        }
    }

    if (i.isModalSubmit() && i.customId === 'spam_modal') {
        const tok = i.fields.getTextInputValue('tok');
        const sid = i.fields.getTextInputValue('sid');
        const kid = i.fields.getTextInputValue('kid');
        const msg = i.fields.getTextInputValue('msg');

        await i.reply({ content: "✅ İşlem başlatıldı. Hesaptan mesajlar gönderiliyor...", ephemeral: true });
        spamBaslat(tok, sid, kid, msg);
    }
});

client.login(process.env.TOKEN);