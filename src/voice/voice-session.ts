import {
  joinVoiceChannel,
  EndBehaviorType,
  VoiceConnection,
  VoiceConnectionStatus,
  entersState,
} from "@discordjs/voice";
import type { VoiceBasedChannel } from "discord.js";
import { OpusEncoder } from "@discordjs/opus";
import type { TranscriptionSegment, AudioChunk } from "../types.js";
import { AudioBuffer } from "./audio-buffer.js";
import { pcmToWav } from "./wav-encoder.js";
import { TranscriptionService } from "../services/transcription.js";

export class VoiceSession {
  private connection: VoiceConnection;
  private segments: TranscriptionSegment[] = [];
  private audioBuffers = new Map<string, AudioBuffer>();
  private subscribedUsers = new Set<string>();
  private startTime: number;
  private guildId: string;
  private channelName: string;
  private guild: VoiceBasedChannel["guild"];
  private transcriptionService: TranscriptionService;
  private decoder: OpusEncoder;

  constructor(
    guildId: string,
    voiceChannel: VoiceBasedChannel,
    transcriptionService: TranscriptionService
  ) {
    this.guildId = guildId;
    this.channelName = voiceChannel.name;
    this.guild = voiceChannel.guild;
    this.startTime = Date.now();
    this.transcriptionService = transcriptionService;

    // 48kHz, stereo as Discord sends
    this.decoder = new OpusEncoder(48000, 2);

    this.connection = joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId: guildId,
      adapterCreator: voiceChannel.guild.voiceAdapterCreator,
      selfDeaf: false,
    });
  }

  async start(): Promise<void> {
    // Wait for connection to be ready
    await entersState(this.connection, VoiceConnectionStatus.Ready, 20_000);

    // Listen for users speaking
    this.connection.receiver.speaking.on("start", (userId) => {
      this.subscribeToUser(userId);
    });
  }

  private subscribeToUser(userId: string): void {
    if (this.subscribedUsers.has(userId)) {
      return;
    }
    this.subscribedUsers.add(userId);

    const opusStream = this.connection.receiver.subscribe(userId, {
      end: {
        behavior: EndBehaviorType.AfterSilence,
        duration: 1000,
      },
    });

    if (!this.audioBuffers.has(userId)) {
      this.audioBuffers.set(userId, new AudioBuffer(userId));
    }
    const buffer = this.audioBuffers.get(userId)!;

    opusStream.on("data", (packet: Buffer) => {
      try {
        const pcm = this.decoder.decode(packet);
        const chunk = buffer.appendPcm(pcm);
        if (chunk) {
          this.processChunk(chunk).catch((err) =>
            console.error(`Transcription error for user ${userId}:`, err)
          );
        }
      } catch (err) {
        // Opus decode errors can happen occasionally, skip the packet
      }
    });

    opusStream.on("end", () => {
      this.subscribedUsers.delete(userId);

      // Flush remaining audio for this user
      const userBuffer = this.audioBuffers.get(userId);
      if (userBuffer?.hasData()) {
        const chunk = userBuffer.flush();
        if (chunk) {
          this.processChunk(chunk).catch((err) =>
            console.error(`Transcription error for user ${userId}:`, err)
          );
        }
      }
    });
  }

  private async processChunk(chunk: AudioChunk): Promise<void> {
    const wav = pcmToWav(chunk.pcmBuffer);
    const text = await this.transcriptionService.transcribe(wav);

    if (!text || text.trim().length === 0) {
      return;
    }

    // Resolve display name
    let displayName = "Unknown User";
    try {
      const member = await this.guild.members.fetch(chunk.userId);
      displayName = member.displayName;
    } catch {
      displayName = `User-${chunk.userId.slice(-4)}`;
    }

    this.segments.push({
      speakerUserId: chunk.userId,
      speakerDisplayName: displayName,
      text: text.trim(),
      startTime: chunk.startTime,
      endTime: chunk.endTime,
    });
  }

  async stop(): Promise<TranscriptionSegment[]> {
    // Flush all remaining audio buffers
    const flushPromises: Promise<void>[] = [];
    for (const [userId, buffer] of this.audioBuffers) {
      if (buffer.hasData()) {
        const chunk = buffer.flush();
        if (chunk) {
          flushPromises.push(this.processChunk(chunk));
        }
      }
    }
    await Promise.allSettled(flushPromises);

    // Destroy voice connection
    this.connection.destroy();

    return [...this.segments];
  }

  getSegments(): TranscriptionSegment[] {
    return [...this.segments];
  }

  getParticipants(): string[] {
    const names = new Set(this.segments.map((s) => s.speakerDisplayName));
    return [...names];
  }

  getDuration(): number {
    return Date.now() - this.startTime;
  }

  getChannelName(): string {
    return this.channelName;
  }
}
