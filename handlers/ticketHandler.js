const {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder,
  StringSelectMenuBuilder,
} = require('discord.js');
require('dotenv').config();

const openTickets = new Map();

async function handleTicketSelect(interaction) {
  await interaction.deferReply({ ephemeral: true });

  const guild = interaction.guild;
  const member = interaction.member;
  const selected = interaction.values[0];
  const category = selected.split('_').slice(2).join('_');

  // รีเซ็ต dropdown กลับเป็น placeholder
  const originalMenu = interaction.message.components[0].components[0];
  const resetMenu = new StringSelectMenuBuilder()
    .setCustomId('ticket_select')
    .setPlaceholder(originalMenu.placeholder)
    .addOptions(originalMenu.options.map(o => ({
      label: o.label,
      value: o.value,
      emoji: o.emoji?.name || undefined,
    })));
  await interaction.message.edit({
    components: [new ActionRowBuilder().addComponents(resetMenu)],
  });

  if (openTickets.has(member.id)) {
    const existing = guild.channels.cache.get(openTickets.get(member.id));
    if (existing) {
      return interaction.editReply(`❌ คุณมี Ticket ที่เปิดอยู่แล้ว: ${existing}`);
    } else {
      openTickets.delete(member.id);
    }
  }

  const adminRoleId = process.env.ADMIN_ROLE_ID;
  const ticketCategoryId = process.env.TICKET_CATEGORY_ID;

  const permissionOverwrites = [
    { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
    {
      id: member.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
      ],
    },
  ];

  if (adminRoleId) {
    permissionOverwrites.push({
      id: adminRoleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.ManageChannels,
      ],
    });
  }

  try {
    const ticketChannel = await guild.channels.create({
      name: `🎫-${member.displayName}`,
      type: ChannelType.GuildText,
      parent: ticketCategoryId || null,
      permissionOverwrites,
    });

    openTickets.set(member.id, ticketChannel.id);

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`🎫 Ticket — ${category}`)
      .setDescription(
        `สวัสดี ${member} !\n\n` +
        `**หัวข้อ:** ${category}\n\n` +
        `กรุณาอธิบายปัญหาหรือคำถามของคุณได้เลย ทีมงานจะเข้ามาช่วยเหลือโดยเร็ว`
      )
      .setTimestamp();

    const closeRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`close_ticket_${member.id}`)
        .setLabel('🔒 ปิด Ticket')
        .setStyle(ButtonStyle.Danger)
    );

    await ticketChannel.send({
      content: adminRoleId ? `<@&${adminRoleId}>` : '',
      embeds: [embed],
      components: [closeRow],
    });

    // แจ้งเตือนสำเร็จ แล้วลบหลัง 15 วิ
    await interaction.editReply(`✅ เปิด Ticket สำเร็จ! → ${ticketChannel}`);
    setTimeout(async () => {
      await interaction.deleteReply().catch(() => {});
    }, 15000);

  } catch (err) {
    console.error('[Ticket Create]', err);
    await interaction.editReply('❌ ไม่สามารถสร้าง Ticket ได้ ตรวจสอบสิทธิ์ของบอท');
  }
}

async function handleCloseTicket(interaction) {
  const adminRoleId = process.env.ADMIN_ROLE_ID;

  // เช็คว่าเป็น Admin ไหม
  if (adminRoleId && !interaction.member.roles.cache.has(adminRoleId)) {
    return interaction.reply({
      content: '❌ เฉพาะ Admin เท่านั้นที่สามารถปิด Ticket ได้',
      ephemeral: true,
    });
  }

  await interaction.deferReply({ ephemeral: true });

  const guild = interaction.guild;
  const channel = interaction.channel;
  const logChannelId = process.env.TICKET_LOG_CHANNEL_ID;

  try {
    let allMessages = [];
    let lastId;

    while (true) {
      const options = { limit: 100 };
      if (lastId) options.before = lastId;
      const messages = await channel.messages.fetch(options);
      if (messages.size === 0) break;
      allMessages = allMessages.concat([...messages.values()]);
      lastId = messages.last().id;
      if (messages.size < 100) break;
    }

    allMessages.reverse();

    const logText =
      `=== Ticket Log ===\n` +
      `ห้อง   : ${channel.name}\n` +
      `ปิดโดย : ${interaction.user.tag}\n` +
      `วันที่  : ${new Date().toLocaleString('th-TH')}\n` +
      `${'='.repeat(40)}\n\n` +
      allMessages.map(m => {
        const time = new Date(m.createdTimestamp).toLocaleString('th-TH');
        const content = m.content || (m.embeds.length ? '[embed]' : '[attachment]');
        return `[${time}] ${m.author.tag}: ${content}`;
      }).join('\n');

    if (logChannelId) {
      const logChannel = guild.channels.cache.get(logChannelId);
      if (logChannel) {
        const buffer = Buffer.from(logText, 'utf-8');
        const attachment = new AttachmentBuilder(buffer, {
          name: `${channel.name}-${Date.now()}.txt`,
        });
        // ส่งแค่ไฟล์ .txt เลย ไม่มี embed
        await logChannel.send({ files: [attachment] });
      }
    }

    for (const [userId, chId] of openTickets.entries()) {
      if (chId === channel.id) { openTickets.delete(userId); break; }
    }

    await interaction.editReply('✅ บันทึก Log สำเร็จ กำลังลบห้อง...');
    setTimeout(() => channel.delete().catch(console.error), 3000);
  } catch (err) {
    console.error('[Ticket Close]', err);
    await interaction.editReply('❌ ปิด Ticket ไม่สำเร็จ');
  }
}

module.exports = { handleTicketSelect, handleCloseTicket };
