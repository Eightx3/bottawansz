const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  PermissionFlagsBits,
} = require('discord.js');
require('dotenv').config();

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-ticket')
    .setDescription('🎫 ส่งแผง Ticket ไปยังช่อง')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(o =>
      o.setName('title').setDescription('หัวข้อ embed').setRequired(false)
    )
    .addStringOption(o =>
      o.setName('description').setDescription('คำอธิบาย (ใช้ \\n ขึ้นบรรทัด)').setRequired(false)
    )
    .addStringOption(o =>
      o.setName('color').setDescription('สีขอบ hex เช่น #5865F2').setRequired(false)
    )
    .addStringOption(o =>
      o.setName('image_url').setDescription('URL รูปภาพใน embed').setRequired(false)
    )
    .addStringOption(o =>
      o.setName('categories')
        .setDescription('หัวข้อ dropdown คั่นด้วย , เช่น แจ้งปัญหา,สมัครทีม,อื่นๆ')
        .setRequired(false)
    )
    .addStringOption(o =>
      o.setName('placeholder')
        .setDescription('ข้อความใน dropdown เช่น เลือกหมวดหมู่')
        .setRequired(false)
    )
    .addChannelOption(o =>
      o.setName('channel').setDescription('ช่องที่จะส่งแผง').setRequired(false)
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const title         = interaction.options.getString('title') || 'ระบบ Ticket';
    const desc          = (interaction.options.getString('description') || 'กรุณาเปิด Ticket เฉพาะปัญหาที่จำเป็นต้องให้ทีมงานช่วยเหลือเท่านั้น\nห้ามเปิด Ticket ซ้ำสำหรับปัญหาเดียวกัน').replace(/\\n/g, '\n');
    const colorRaw      = interaction.options.getString('color') || '#5865F2';
    const imageUrl      = interaction.options.getString('image_url');
    const categoriesRaw = interaction.options.getString('categories') || 'แจ้งปัญหา,สมัครทีม,อื่นๆ';
    const placeholder   = interaction.options.getString('placeholder') || '📋 เลือกหมวดหมู่';
    const targetChannel =
      interaction.options.getChannel('channel') ||
      interaction.guild.channels.cache.get(process.env.TICKET_CHANNEL_ID) ||
      interaction.channel;

    const color = parseInt(colorRaw.replace('#', ''), 16) || 0x5865f2;
    const categories = categoriesRaw.split(',').map(c => c.trim()).filter(Boolean);

    const embed = new EmbedBuilder()
      .setTitle(title)
      .setDescription(desc)
      .setColor(isNaN(color) ? 0x5865f2 : color);

    if (imageUrl) embed.setImage(imageUrl);

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('ticket_select')
      .setPlaceholder(placeholder)
      .addOptions(
        categories.map((cat, i) => ({
          label: cat,
          value: `ticket_${i}_${cat}`,
          emoji: getEmoji(i),
        }))
      );

    const row = new ActionRowBuilder().addComponents(selectMenu);

    await targetChannel.send({ embeds: [embed], components: [row] });
    await interaction.editReply(`✅ ส่งแผง Ticket ไปยัง ${targetChannel} สำเร็จ!`);
  },
};

function getEmoji(index) {
  const emojis = ['📌', '👥', '❓', '⚙️', '💬', '🔧', '📝', '🎮'];
  return emojis[index % emojis.length];
}
