import { GuildMember, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types.js";
import { getSession, startSession } from "../voice/session-manager.js";

export const join: Command = {
  data: new SlashCommandBuilder()
    .setName("join")
    .setDescription("Join your voice channel and start recording"),

  async execute(interaction) {
    const member = interaction.member as GuildMember;
    const voiceChannel = member.voice.channel;

    if (!voiceChannel) {
      await interaction.reply({
        content: "You need to be in a voice channel first.",
        ephemeral: true,
      });
      return;
    }

    const guildId = interaction.guildId!;
    const existing = getSession(guildId);

    if (existing) {
      await interaction.reply({
        content: "Already recording in this server. Use `/leave` to stop first.",
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply();

    try {
      await startSession(guildId, voiceChannel, interaction.channel!);
      await interaction.editReply(
        `Joined **${voiceChannel.name}**. Recording has started.`
      );
    } catch (error) {
      console.error("Failed to join voice channel:", error);
      await interaction.editReply("Failed to join the voice channel.");
    }
  },
};
