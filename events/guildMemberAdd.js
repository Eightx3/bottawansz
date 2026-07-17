require('dotenv').config();

module.exports = {
  name: 'guildMemberAdd',
  async execute(member, client) {

    // ── 1) ให้ยศ Unverified ─────────────────────────────────────────────────
    const unverifiedRoleId = process.env.UNVERIFIED_ROLE_ID;
    if (unverifiedRoleId) {
      try {
        const role = member.guild.roles.cache.get(unverifiedRoleId);
        if (role) await member.roles.add(role);
      } catch (err) {
        console.error('[MemberAdd] role error:', err);
      }
    }

    // ── 2) ส่งข้อความต้อนรับ ────────────────────────────────────────────────
    const welcomeChannelId = process.env.WELCOME_CHANNEL_ID;
    if (!welcomeChannelId) return;

    try {
      const channel = member.guild.channels.cache.get(welcomeChannelId);
      if (!channel?.isTextBased()) return;

      const memberCount = member.guild.memberCount;

      await channel.send({
        embeds: [{
          color: 0x57f287,
          title: '👋 ยินดีต้อนรับ!',
          thumbnail: { url: member.user.displayAvatarURL({ dynamic: true, size: 256 }) },
          description: [
            `สวัสดี ${member} ยินดีต้อนรับสู่ **${member.guild.name}**!`,
            `คุณเป็นสมาชิกคนที่ **${memberCount}** 🎉`,
          ].join('\n'),
          footer: { text: member.user.tag },
          timestamp: new Date().toISOString(),
        }],
      });
    } catch (err) {
      console.error('[MemberAdd] welcome error:', err);
    }
  },
};
