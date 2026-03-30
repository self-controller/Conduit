import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { getSession } from "../voice/session-manager.js";

export const status: Command = {
  data: new SlashCommandBuilder()
    .setName("status")
    .setDescription("Check if the bot is currently recording"),

  async execute(interaction) {
    const guildId = interaction.guildId!;
    const session = getSession(guildId);

    if (!session) {
      await interaction.reply({
        content: "Not currently recording in this server.",
        ephemeral: true,
      });
      return;
    }

    const duration = session.getDuration();
    const minutes = Math.floor(duration / 60000);
    const seconds = Math.floor((duration % 60000) / 1000);
    const segments = session.getSegments();
    const participants = session.getParticipants();

    await interaction.reply({
      content: [
        "**Recording Status**",
        `Channel: **${session.getChannelName()}**`,
        `Duration: **${minutes}m ${seconds}s**`,
        `Segments transcribed: **${segments.length}**`,
        `Participants: **${participants.length > 0 ? participants.join(", ") : "None yet"}**`,
      ].join("\n"),
      ephemeral: true,
    });
  },
};
