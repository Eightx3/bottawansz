const {
  ChannelType,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');
require('dotenv').config();

// channelId -> ownerId
const tempChannels = new Map();

// ─── Panel ────────────────────────────────────────────────────────────────────

function buildPanel() {
  const embed = new EmbedBuilder()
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

  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('voice_lock')    .setLabel('ล็อคห้อง')   .setEmoji('🔒').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('voice_unlock')  .setLabel('ปลดล็อค')   .setEmoji('🔓').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('voice_rename')  .setLabel('เปลี่ยนชื่อ').setEmoji('✏️').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('voice_limit')   .setLabel('จำกัดผู้ใช้').setEmoji('👥').setStyle(ButtonStyle.Primary),
  );
  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('voice_transfer').setLabel('โอนสิทธิ์') .setEmoji('👑').setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('voice_owner')   .setLabel('เจ้าของ')   .setEmoji('📋').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('voice_claim')   .setLabel('อ้างสิทธิ์').setEmoji('🏳️').setStyle(ButtonStyle.Danger),
  );

  return { embeds: [embed], components: [row1, row2] };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isOwner(member) {
  const ch = member.voice?.channel;
  if (!ch || !tempChannels.has(ch.id)) return false;
  return tempChannels.get(ch.id) === member.id;
}

// ─── voiceStateUpdate ─────────────────────────────────────────────────────────

async function handleVoiceStateUpdate(oldState, newState, client) {
  const lobbyId   = process.env.VOICE_LOBBY_CHANNEL_ID;
  const panelChId = process.env.VOICE_PANEL_CHANNEL_ID;

  // เข้า lobby → สร้างห้องใหม่
  if (newState.channelId === lobbyId) {
    const member   = newState.member;
    const guild    = newState.guild;
    const category = newState.channel?.parent;

    try {
      const newChannel = await guild.channels.create({
        name: `🎮 ห้องของ ${member.displayName}`,
        type: ChannelType.GuildVoice,
        parent: category,
        permissionOverwrites: [
          {
            id: guild.id,
            allow: [PermissionFlagsBits.Connect, PermissionFlagsBits.ViewChannel],
          },
          {
            id: member.id,
            allow: [
              PermissionFlagsBits.Connect,
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.MoveMembers,
              PermissionFlagsBits.MuteMembers,
              PermissionFlagsBits.DeafenMembers,
            ],
          },
        ],
      });

      tempChannels.set(newChannel.id, member.id);
      await member.voice.setChannel(newChannel);
      console.log(`🔊 Created temp channel: ${newChannel.name}`);

      // ส่ง panel เข้า Open Chat ของห้อง voice นั้นเลย
      try {
        await newChannel.send({
          content: `${member} ใช้ปุ่มด้านล่างเพื่อจัดการห้องของคุณ`,
          ...buildPanel(),
        });
      } catch (e) {
        console.error('[Voice Panel]', e);
      }
    } catch (err) {
      console.error('[Voice Create]', err);
    }
  }

  // ออกจากห้อง temp → ลบถ้าว่าง
  if (oldState.channelId && tempChannels.has(oldState.channelId)) {
    const channel = oldState.channel;
    if (channel && channel.members.size === 0) {
      try {
        await channel.delete();
        tempChannels.delete(oldState.channelId);
        console.log(`🗑️ Deleted empty temp channel: ${channel.name}`);
      } catch (err) {
        console.error('[Voice Delete]', err);
      }
    }
  }
}

// ─── Button Handler ───────────────────────────────────────────────────────────

async function handleVoiceButton(interaction) {
  const { customId, member } = interaction;

  if (customId === 'voice_lock') {
    if (!isOwner(member)) return interaction.reply({ content: '❌ คุณไม่ใช่เจ้าของห้องนี้', ephemeral: true });
    await member.voice.channel.permissionOverwrites.edit(interaction.guild.id, { Connect: false });
    return interaction.reply({ content: '🔒 ล็อคห้องแล้ว', ephemeral: true });
  }

  if (customId === 'voice_unlock') {
    if (!isOwner(member)) return interaction.reply({ content: '❌ คุณไม่ใช่เจ้าของห้องนี้', ephemeral: true });
    await member.voice.channel.permissionOverwrites.edit(interaction.guild.id, { Connect: true });
    return interaction.reply({ content: '🔓 ปลดล็อคห้องแล้ว', ephemeral: true });
  }

  if (customId === 'voice_rename') {
    if (!isOwner(member)) return interaction.reply({ content: '❌ คุณไม่ใช่เจ้าของห้องนี้', ephemeral: true });
    const modal = new ModalBuilder()
      .setCustomId('modal_voice_rename')
      .setTitle('เปลี่ยนชื่อห้อง')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('new_name')
            .setLabel('ชื่อห้องใหม่')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(32)
            .setRequired(true)
        )
      );
    return interaction.showModal(modal);
  }

  if (customId === 'voice_limit') {
    if (!isOwner(member)) return interaction.reply({ content: '❌ คุณไม่ใช่เจ้าของห้องนี้', ephemeral: true });
    const modal = new ModalBuilder()
      .setCustomId('modal_voice_limit')
      .setTitle('จำกัดจำนวนผู้ใช้')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('limit_count')
            .setLabel('จำนวนคนสูงสุด (0 = ไม่จำกัด)')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(2)
            .setRequired(true)
        )
      );
    return interaction.showModal(modal);
  }

  if (customId === 'voice_transfer') {
    if (!isOwner(member)) return interaction.reply({ content: '❌ คุณไม่ใช่เจ้าของห้องนี้', ephemeral: true });
    const modal = new ModalBuilder()
      .setCustomId('modal_voice_transfer')
      .setTitle('โอนสิทธิ์ห้อง')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('target_id')
            .setLabel('User ID ของคนที่จะโอนให้')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
        )
      );
    return interaction.showModal(modal);
  }

  if (customId === 'voice_owner') {
    const ch = member.voice?.channel;
    if (!ch || !tempChannels.has(ch.id)) return interaction.reply({ content: '❌ คุณไม่ได้อยู่ในห้อง temp', ephemeral: true });
    const ownerId = tempChannels.get(ch.id);
    return interaction.reply({ content: `👑 เจ้าของห้องนี้คือ <@${ownerId}>`, ephemeral: true });
  }

  if (customId === 'voice_claim') {
    const ch = member.voice?.channel;
    if (!ch || !tempChannels.has(ch.id)) return interaction.reply({ content: '❌ คุณไม่ได้อยู่ในห้อง temp', ephemeral: true });
    const ownerId = tempChannels.get(ch.id);
    if (ch.members.has(ownerId)) return interaction.reply({ content: '❌ เจ้าของยังอยู่ในห้อง ไม่สามารถอ้างสิทธิ์ได้', ephemeral: true });
    tempChannels.set(ch.id, member.id);
    return interaction.reply({ content: '✅ คุณเป็นเจ้าของห้องนี้แล้ว', ephemeral: true });
  }
}

// ─── Modal Handler ────────────────────────────────────────────────────────────

async function handleVoiceModal(interaction) {
  const { customId, member } = interaction;

  if (customId === 'modal_voice_rename') {
    const newName = interaction.fields.getTextInputValue('new_name');
    const ch = member.voice?.channel;
    if (!ch) return interaction.reply({ content: '❌ คุณไม่ได้อยู่ในห้อง', ephemeral: true });
    await ch.setName(newName);
    return interaction.reply({ content: `✅ เปลี่ยนชื่อห้องเป็น **${newName}** แล้ว`, ephemeral: true });
  }

  if (customId === 'modal_voice_limit') {
    const limit = parseInt(interaction.fields.getTextInputValue('limit_count'));
    if (isNaN(limit) || limit < 0 || limit > 99) return interaction.reply({ content: '❌ กรุณาใส่ตัวเลข 0-99', ephemeral: true });
    const ch = member.voice?.channel;
    if (!ch) return interaction.reply({ content: '❌ คุณไม่ได้อยู่ในห้อง', ephemeral: true });
    await ch.setUserLimit(limit);
    return interaction.reply({ content: `✅ จำกัดผู้ใช้เป็น **${limit === 0 ? 'ไม่จำกัด' : limit + ' คน'}** แล้ว`, ephemeral: true });
  }

  if (customId === 'modal_voice_transfer') {
    const targetId = interaction.fields.getTextInputValue('target_id').trim();
    const ch = member.voice?.channel;
    if (!ch) return interaction.reply({ content: '❌ คุณไม่ได้อยู่ในห้อง', ephemeral: true });
    if (!ch.members.has(targetId)) return interaction.reply({ content: '❌ ผู้ใช้นั้นไม่ได้อยู่ในห้องของคุณ', ephemeral: true });
    tempChannels.set(ch.id, targetId);
    return interaction.reply({ content: `✅ โอนสิทธิ์ให้ <@${targetId}> แล้ว`, ephemeral: true });
  }
}

// ─── Cleanup ──────────────────────────────────────────────────────────────────

async function cleanupTempChannels(client) {
  const lobbyId = process.env.VOICE_LOBBY_CHANNEL_ID;
  if (!lobbyId) return;
  let deleted = 0;
  for (const guild of client.guilds.cache.values()) {
    await guild.channels.fetch();
    const lobbyChannel = guild.channels.cache.get(lobbyId);
    if (!lobbyChannel) continue;
    const category = lobbyChannel.parent;
    if (!category) continue;
    for (const channel of category.children.cache.values()) {
      if (
        channel.type === ChannelType.GuildVoice &&
        channel.id !== lobbyId &&
        channel.members.size === 0 &&
        channel.name.startsWith('🎮')
      ) {
        try { await channel.delete(); deleted++; } catch {}
      }
    }
  }
  console.log(`✅ Cleanup done — deleted ${deleted} empty temp channel(s)`);
}

module.exports = {
  handleVoiceStateUpdate,
  handleVoiceButton,
  handleVoiceModal,
  cleanupTempChannels,
  tempChannels,
};
