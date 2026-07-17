require('dotenv').config();

module.exports = {
  name: 'guildMemberRemove',
  async execute(member, client) {
    const leaveChannelId = process.env.LEAVE_CHANNEL_ID;
    if (!leaveChannelId) return;

    try {
      const channel = member.guild.channels.cache.get(leaveChannelId);
      if (!channel?.isTextBased()) return;

      const memberCount = member.guild.memberCount;
      const joinedAt = member.joinedAt
        ? `<t:${Math.floor(member.joinedAt.getTime() / 1000)}:R>`
        : 'ไม่ทราบ';

      await channel.send({
        embeds: [{
          color: 0xed4245,
          title: '👋 มีสมาชิกออกจากเซิร์ฟเวอร์',
          thumbnail: { url: member.user.displayAvatarURL({ dynamic: true, size: 256 }) },
          description: [
            `**${member.user.tag}** ได้ออกจากเซิร์ฟเวอร์`,
            `เข้าร่วมเมื่อ: ${joinedAt}`,
            `สมาชิกทั้งหมด: **${memberCount}** คน`,
          ].join('\n'),
          footer: { text: `ID: ${member.user.id}` },
          timestamp: new Date().toISOString(),
        }],
      });
    } catch (err) {
      console.error('[MemberRemove]', err);
    }
  },
};
