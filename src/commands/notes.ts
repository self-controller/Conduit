import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { getSession } from "../voice/session-manager.js";

export const notes: Command = {
  data: new SlashCommandBuilder()
    .setName("notes")
    .setDescription("View the current transcription"),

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

    const segments = session.getSegments();

    if (segments.length === 0) {
      await interaction.reply({
        content: "No transcription captured yet. Start speaking!",
        ephemeral: true,
      });
      return;
    }

    const transcript = segments
      .map(
        (s) =>
          `**${s.speakerDisplayName}** (${new Date(s.startTime).toLocaleTimeString()}): ${s.text}`
      )
      .join("\n");

    const content =
      transcript.length > 1900
        ? transcript.slice(0, 1900) + "\n... (truncated)"
        : transcript;

    await interaction.reply({
      content: `**Current Transcription:**\n${content}`,
      ephemeral: true,
    });
  },
};
