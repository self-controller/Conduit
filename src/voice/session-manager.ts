import type { TextBasedChannel, VoiceBasedChannel } from "discord.js";
import type { MeetingNotes, TranscriptionSegment } from "../types.js";
import { VoiceSession } from "./voice-session.js";
import { TranscriptionService } from "../services/transcription.js";
import { SummarizationService } from "../services/summarization.js";
import { config } from "../config.js";

const sessions = new Map<string, VoiceSession>();

const transcriptionService = new TranscriptionService(config.openaiApiKey);
const summarizationService = new SummarizationService(config.anthropicApiKey);

export function getSession(guildId: string): VoiceSession | undefined {
  return sessions.get(guildId);
}

export async function startSession(
  guildId: string,
  voiceChannel: VoiceBasedChannel,
  textChannel: TextBasedChannel
): Promise<VoiceSession> {
  const session = new VoiceSession(guildId, voiceChannel, transcriptionService);
  sessions.set(guildId, session);
  await session.start();
  return session;
}

export async function endSession(
  guildId: string
): Promise<MeetingNotes | null> {
  const session = sessions.get(guildId);
  if (!session) {
    return null;
  }

  const segments = await session.stop();
  sessions.delete(guildId);

  if (segments.length === 0) {
    return null;
  }

  const duration = session.getDuration();
  const notes = await summarizationService.summarize(segments, duration);
  return notes;
}

export function destroyAllSessions(): void {
  for (const [guildId, session] of sessions) {
    session.stop().catch(() => {});
  }
  sessions.clear();
}
