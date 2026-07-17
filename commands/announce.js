const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} = require('discord.js');
require('dotenv').config();

module.exports = {
  data: new SlashCommandBuilder()
    .setName('announce')
    .setDescription('📢 ส่งประกาศ')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction) {
    const modal = new ModalBuilder()
      .setCustomId('announce_modal')
      .setTitle('📢 สร้างประกาศ');

    const titleInput = new TextInputBuilder()
      .setCustomId('announce_title')
      .setLabel('หัวข้อประกาศ')
      .setPlaceholder('หัวข้อที่นี่...')
      .setStyle(TextInputStyle.Short)
      .setMaxLength(256)
      .setRequired(true);

    const descInput = new TextInputBuilder()
      .setCustomId('announce_desc')
      .setLabel('เนื้อหา')
      .setPlaceholder('พิมพ์เนื้อหาที่นี่...')
      .setStyle(TextInputStyle.Paragraph)
      .setMaxLength(4000)
      .setRequired(true);

    const colorInput = new TextInputBuilder()
      .setCustomId('announce_color')
      .setLabel('สีขอบ (hex) — ไม่ใส่ก็ได้')
      .setPlaceholder('เช่น #5865F2')
      .setStyle(TextInputStyle.Short)
      .setRequired(false);

    const imageInput = new TextInputBuilder()
      .setCustomId('announce_image')
      .setLabel('URL รูปภาพ — ไม่ใส่ก็ได้')
      .setPlaceholder('https://i.imgur.com/xxxx.png')
      .setStyle(TextInputStyle.Short)
      .setRequired(false);

    const pingInput = new TextInputBuilder()
      .setCustomId('announce_ping')
      .setLabel('Ping — ไม่ใส่ก็ได้')
      .setPlaceholder('@everyone หรือ @here')
      .setStyle(TextInputStyle.Short)
      .setRequired(false);

    modal.addComponents(
      new ActionRowBuilder().addComponents(titleInput),
      new ActionRowBuilder().addComponents(descInput),
      new ActionRowBuilder().addComponents(colorInput),
      new ActionRowBuilder().addComponents(imageInput),
      new ActionRowBuilder().addComponents(pingInput),
    );

    await interaction.showModal(modal);
  },
};
