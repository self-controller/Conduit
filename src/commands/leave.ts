import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command, MeetingNotes } from "../types.js";
import { endSession, getSession } from "../voice/session-manager.js";

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }
  return `${minutes}m ${seconds % 60}s`;
}

function buildNotesEmbed(notes: MeetingNotes): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setTitle(notes.title)
    .setColor(0x5865f2)
    .setDescription(notes.summary)
    .addFields(
      {
        name: "Participants",
        value: notes.participants.join(", ") || "None detected",
      },
      {
        name: "Duration",
        value: notes.duration,
        inline: true,
      },
      {
        name: "Date",
        value: notes.date,
        inline: true,
      }
    );

  if (notes.keyDecisions.length > 0) {
    embed.addFields({
      name: "Key Decisions",
      value: notes.keyDecisions.map((d) => `- ${d}`).join("\n"),
    });
  }

  if (notes.actionItems.length > 0) {
    embed.addFields({
      name: "Action Items",
      value: notes.actionItems
        .map((a) => `- **${a.assignee}**: ${a.task}`)
        .join("\n"),
    });
  }

  return embed;
}

export const leave: Command = {
  data: new SlashCommandBuilder()
    .setName("leave")
    .setDescription("Leave the voice channel and generate meeting notes"),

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

    await interaction.deferReply();

    try {
      const notes = await endSession(guildId);

      if (!notes) {
        await interaction.editReply(
          "Session ended but no transcription was captured."
        );
        return;
      }

      const embed = buildNotesEmbed(notes);

      // Also include the full transcript as a follow-up if it's not too long
      await interaction.editReply({ embeds: [embed] });

      if (notes.fullTranscript && notes.fullTranscript.length > 0) {
        const transcript =
          notes.fullTranscript.length > 1900
            ? notes.fullTranscript.slice(0, 1900) + "\n... (truncated)"
            : notes.fullTranscript;

        await interaction.followUp({
          content: `**Full Transcript:**\n\`\`\`\n${transcript}\n\`\`\``,
        });
      }
    } catch (error) {
      console.error("Failed to generate meeting notes:", error);
      await interaction.editReply(
        "An error occurred while generating meeting notes."
      );
    }
  },
};
