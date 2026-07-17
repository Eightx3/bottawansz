const { handleVoiceStateUpdate } = require('../handlers/voiceHandler');

module.exports = {
  name: 'voiceStateUpdate',
  async execute(oldState, newState, client) {
    await handleVoiceStateUpdate(oldState, newState, client);
  },
};
