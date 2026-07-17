const {
  SlashCommandBuilder,
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
require('dotenv').config();

function buildPanel() {
  const { EmbedBuilder: EB, ActionRowBuilder: AR, ButtonBuilder: BB, ButtonStyle: BS } = require('discord.js');
  const embed = new EB()
    .setColor(0x5865f2)
    .setTitle('🎮 จัดการห้องพูดคุยของคุณ')
    .setDescription([
      '🔒 **ล็อคห้อง** — ปิดไม่ให้คนอื่นเข้า',
      '🔓 **ปลดล็อค** — เปิดให้คนเข้าได้',
      '✏️ **เปลี่ยนชื่อ** — ตั้งชื่อห้องใหม่',
      '👥 **จำกัดผู้ใช้** — กำหนดจำนวนคนสูงสุด',
      '👑 **โอนสิทธิ์** — ส่งความเป็นเจ้าของให้คนอื่น',
      '📋 **เจ้าของ** — ดูว่าใครเป็นเจ้าของห้อง',
      '🏳️ **อ้างสิทธิ์** — รับห้องเมื่อเจ้าของออกไปแล้ว',
    ].join('\n'))
    .setFooter({ text: 'เฉพาะเจ้าของห้องเท่านั้นที่กดได้' });

  const row1 = new AR().addComponents(
    new BB().setCustomId('voice_lock')    .setLabel('ล็อคห้อง')   .setEmoji('🔒').setStyle(BS.Secondary),
    new BB().setCustomId('voice_unlock')  .setLabel('ปลดล็อค')   .setEmoji('🔓').setStyle(BS.Secondary),
    new BB().setCustomId('voice_rename')  .setLabel('เปลี่ยนชื่อ').setEmoji('✏️').setStyle(BS.Primary),
    new BB().setCustomId('voice_limit')   .setLabel('จำกัดผู้ใช้').setEmoji('👥').setStyle(BS.Primary),
  );
  const row2 = new AR().addComponents(
    new BB().setCustomId('voice_transfer').setLabel('โอนสิทธิ์') .setEmoji('👑').setStyle(BS.Danger),
    new BB().setCustomId('voice_owner')   .setLabel('เจ้าของ')   .setEmoji('📋').setStyle(BS.Secondary),
    new BB().setCustomId('voice_claim')   .setLabel('อ้างสิทธิ์').setEmoji('🏳️').setStyle(BS.Danger),
  );
  return { embeds: [embed], components: [row1, row2] };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup-voice')
    .setDescription('🔊 สร้างช่อง Lobby + Panel สำหรับจัดการห้องพูดคุย')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(o =>
      o.setName('category').setDescription('ชื่อ Category').setRequired(false)
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    const guild        = interaction.guild;
    const categoryName = interaction.options.getString('category') || '🔊 ห้องพูดคุย';

    // สร้าง Category
    const category = await guild.channels.create({
      name: categoryName,
      type: ChannelType.GuildCategory,
    });

    // สร้าง Lobby voice
    const lobby = await guild.channels.create({
      name: '➕ สร้างห้องใหม่',
      type: ChannelType.GuildVoice,
      parent: category.id,
    });

    // สร้าง Panel text channel (ทุกคนอ่านได้ แต่พิมพ์ไม่ได้)
    const panelCh = await guild.channels.create({
      name: '🎛️-จัดการห้อง',
      type: ChannelType.GuildText,
      parent: category.id,
      permissionOverwrites: [
        {
          id: guild.id,
          allow: [PermissionFlagsBits.ViewChannel],
          deny:  [PermissionFlagsBits.SendMessages],
        },
      ],
    });

    // ส่ง panel เริ่มต้น
    await panelCh.send(buildPanel());

    const embed = new EmbedBuilder()
      .setColor(0x57f287)
      .setTitle('✅ ตั้งค่า Voice System สำเร็จ!')
      .addFields(
        { name: '🎤 Lobby',   value: `<#${lobby.id}>`,   inline: true },
        { name: '🎛️ Panel',  value: `<#${panelCh.id}>`, inline: true },
        { name: '⚠️ ต้องทำต่อ', value: [
          'เพิ่มใน `.env`:',
          `\`VOICE_LOBBY_CHANNEL_ID=${lobby.id}\``,
          `\`VOICE_PANEL_CHANNEL_ID=${panelCh.id}\``,
          'แล้ว restart บอทครับ',
        ].join('\n') },
      )
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  },
};
