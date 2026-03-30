import {
  ChatInputCommandInteraction,
  SlashCommandBuilder,
} from "discord.js";

export interface TranscriptionSegment {
  speakerUserId: string;
  speakerDisplayName: string;
  text: string;
  startTime: number;
  endTime: number;
}

export interface MeetingNotes {
  title: string;
  date: string;
  duration: string;
  participants: string[];
  summary: string;
  keyDecisions: string[];
  actionItems: { assignee: string; task: string }[];
  fullTranscript: string;
}

export interface AudioChunk {
  userId: string;
  pcmBuffer: Buffer;
  startTime: number;
  endTime: number;
}

export interface Command {
  data: SlashCommandBuilder;
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
}
