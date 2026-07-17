const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
} = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('changenick')
    .setDescription('✏️ เปลี่ยนชื่อเล่นให้สมาชิก (Admin เท่านั้น)')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames)
    .addUserOption(o =>
      o.setName('member').setDescription('สมาชิกที่ต้องการเปลี่ยนชื่อ').setRequired(true)
    )
    .addStringOption(o =>
      o.setName('nickname').setDescription('ชื่อเล่นใหม่').setRequired(true)
    ),

  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const target = interaction.options.getMember('member');
    const newNick = interaction.options.getString('nickname').trim();

    if (!target) {
      return interaction.editReply('❌ ไม่พบสมาชิกที่ระบุ');
    }

    try {
      const oldNick = target.displayName;
      await target.setNickname(newNick);

      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('✏️ เปลี่ยนชื่อสำเร็จ')
        .addFields(
          { name: 'สมาชิก', value: `${target}`, inline: true },
          { name: 'ชื่อเดิม', value: oldNick, inline: true },
          { name: 'ชื่อใหม่', value: newNick, inline: true },
        );

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      console.error('[ChangeNick]', err);
      await interaction.editReply('❌ ไม่สามารถเปลี่ยนชื่อได้ ตรวจสอบสิทธิ์ของบอท');
    }
  },
};
