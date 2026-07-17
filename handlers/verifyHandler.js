const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  EmbedBuilder,
} = require('discord.js');
require('dotenv').config();

async function verifyButton(interaction) {
  const verifiedRoleId = process.env.VERIFIED_ROLE_ID;

  // เช็คว่ายืนยันไปแล้วหรือยัง
  if (verifiedRoleId && interaction.member.roles.cache.has(verifiedRoleId)) {
    return interaction.reply({
      content: '❌ คุณยืนยันตัวตนไปแล้ว หากต้องการเปลี่ยนชื่อกรุณาติดต่อ Admin',
      ephemeral: true,
    });
  }

  const modal = new ModalBuilder()
    .setCustomId('verify_modal')
    .setTitle('ยืนยันตัวตน – ใส่ชื่อเล่นของคุณ');

  const nicknameInput = new TextInputBuilder()
    .setCustomId('nickname_input')
    .setLabel('ชื่อเล่น (Nickname)')
    .setPlaceholder('เช่น Steve123')
    .setStyle(TextInputStyle.Short)
    .setMinLength(2)
    .setMaxLength(32)
    .setRequired(true);

  modal.addComponents(new ActionRowBuilder().addComponents(nicknameInput));
  await interaction.showModal(modal);
}

async function verifyModal(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const nickname = interaction.fields.getTextInputValue('nickname_input').trim();
  const member = interaction.member;
  const guild = interaction.guild;

  try {
    await member.setNickname(nickname);

    const verifiedRoleId = process.env.VERIFIED_ROLE_ID;
    const unverifiedRoleId = process.env.UNVERIFIED_ROLE_ID;

    if (verifiedRoleId) {
      const verifiedRole = guild.roles.cache.get(verifiedRoleId);
      if (verifiedRole) await member.roles.add(verifiedRole);
    }
    if (unverifiedRoleId) {
      const unverifiedRole = guild.roles.cache.get(unverifiedRoleId);
      if (unverifiedRole) await member.roles.remove(unverifiedRole);
    }

    const embed = new EmbedBuilder()
      .setColor(0x57f287)
      .setTitle('✅ ยืนยันตัวตนสำเร็จ!')
      .setDescription(`ยินดีต้อนรับ **${nickname}** เข้าสู่เซิร์ฟเวอร์!`);

    await interaction.editReply({ embeds: [embed] });
  } catch (err) {
    console.error('[Verify]', err);
    await interaction.editReply({
      content: '❌ ไม่สามารถเปลี่ยนชื่อได้ อาจเป็นเพราะบอทไม่มีสิทธิ์สูงพอ',
    });
  }
}

module.exports = { verifyButton, verifyModal };
