const { verifyButton, verifyModal }             = require('../handlers/verifyHandler');
const { handleAnnounceModal }                   = require('../handlers/announceHandler');
const { handleTicketSelect, handleCloseTicket } = require('../handlers/ticketHandler');
const { handleVoiceButton, handleVoiceModal }   = require('../handlers/voiceHandler');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction, client) {

    // ── Slash Commands ────────────────────────────────────────────
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      try {
        await command.execute(interaction, client);
      } catch (err) {
        console.error(err);
        const msg = { content: '❌ เกิดข้อผิดพลาด', ephemeral: true };
        interaction.replied || interaction.deferred
          ? interaction.followUp(msg)
          : interaction.reply(msg);
      }
    }

    // ── Select Menus ──────────────────────────────────────────────
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'ticket_select') {
        await handleTicketSelect(interaction);
      }
    }

    // ── Buttons ───────────────────────────────────────────────────
    if (interaction.isButton()) {
      if (interaction.customId === 'verify_btn') {
        await verifyButton(interaction);
      }
      if (interaction.customId.startsWith('close_ticket_')) {
        await handleCloseTicket(interaction);
      }
      if (interaction.customId.startsWith('voice_')) {
        await handleVoiceButton(interaction);
      }
    }

    // ── Modal Submits ─────────────────────────────────────────────
    if (interaction.isModalSubmit()) {
      if (interaction.customId === 'verify_modal') {
        await verifyModal(interaction);
      }
      if (interaction.customId === 'announce_modal') {
        await handleAnnounceModal(interaction);
      }
      if (interaction.customId.startsWith('modal_voice_')) {
        await handleVoiceModal(interaction);
      }
    }
  },
};
