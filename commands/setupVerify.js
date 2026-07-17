const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
} = require('discord.js');
require('dotenv').config();

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-verify')
    .setDescription('🔐 ส่งแผงยืนยันตัวตนไปยังช่อง')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption(o =>
      o.setName('channel').setDescription('ช่องที่จะส่งแผง').setRequired(false)
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const targetChannel =
      interaction.options.getChannel('channel') ||
      interaction.guild.channels.cache.get(process.env.VERIFY_CHANNEL_ID);

    if (!targetChannel) {
      return interaction.editReply('❌ ไม่พบช่องยืนยันตัวตน กรุณาตั้งค่า VERIFY_CHANNEL_ID');
    }

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle('🔐 ยืนยันตัวตน')
      .setDescription(
        '> กดปุ่ม **ยืนยันตัวตน** ด้านล่าง\n' +
        '> จากนั้นใส่ **ชื่อเล่น** ที่คุณต้องการใช้ในเซิร์ฟเวอร์\n\n' +
        '⚠️ หลังยืนยันแล้ว **สมาชิกจะไม่สามารถเปลี่ยนชื่อเองได้**'
      )
      .setThumbnail(interaction.guild.iconURL({ dynamic: true }));

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('verify_btn')
        .setLabel('✅ ยืนยันตัวตน')
        .setStyle(ButtonStyle.Success)
    );

    await targetChannel.send({ embeds: [embed], components: [row] });
    await interaction.editReply(`✅ ส่งแผงยืนยันตัวตนไปยัง ${targetChannel} สำเร็จ!`);
  },
};
