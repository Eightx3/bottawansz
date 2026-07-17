const { cleanupTempChannels } = require('../handlers/voiceHandler');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    console.log(`🤖 Bot online: ${client.user.tag}`);
    client.user.setActivity('Tawansz', { type: 0 });

    // ลบห้อง voice ค้างที่ไม่มีคนอยู่
    await cleanupTempChannels(client);
  },
};
