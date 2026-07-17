const { EmbedBuilder } = require('discord.js');
require('dotenv').config();

async function handleAnnounceModal(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const title    = interaction.fields.getTextInputValue('announce_title').trim();
  const desc     = interaction.fields.getTextInputValue('announce_desc').trim();
  const colorRaw = interaction.fields.getTextInputValue('announce_color').trim();
  const imageUrl = interaction.fields.getTextInputValue('announce_image').trim();
  const ping     = interaction.fields.getTextInputValue('announce_ping').trim();

  const color = colorRaw ? parseInt(colorRaw.replace('#', ''), 16) : 0x5865f2;

  const embed = new EmbedBuilder()
    .setTitle(title)
    .setDescription(desc)
    .setColor(isNaN(color) ? 0x5865f2 : color);

  if (imageUrl) embed.setImage(imageUrl);

  const targetChannel =
    interaction.guild.channels.cache.get(process.env.ANNOUNCE_CHANNEL_ID) ||
    interaction.channel;

  try {
    await targetChannel.send({
      content: ping || null,
      embeds: [embed],
    });
    await interaction.editReply(`✅ ส่งประกาศไปยัง ${targetChannel} สำเร็จ!`);
  } catch (err) {
    console.error('[Announce Modal]', err);
    await interaction.editReply('❌ ส่งไม่สำเร็จ ตรวจสอบสิทธิ์ของบอท');
  }
}

module.exports = { handleAnnounceModal };
