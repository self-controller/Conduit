import type { AudioChunk } from "../types.js";

const SAMPLE_RATE = 48000;
const CHANNELS = 2;
const BYTES_PER_SAMPLE = 2;
const BYTES_PER_SECOND = SAMPLE_RATE * CHANNELS * BYTES_PER_SAMPLE;
const MAX_DURATION_MS = 30_000;
const MAX_BYTES = (MAX_DURATION_MS / 1000) * BYTES_PER_SECOND;

export class AudioBuffer {
  private chunks: Buffer[] = [];
  private totalBytes = 0;
  private startTime: number;
  private userId: string;

  constructor(userId: string) {
    this.userId = userId;
    this.startTime = Date.now();
  }

  /**
   * Append PCM data. Returns an AudioChunk if the buffer has reached
   * the max duration threshold, otherwise null.
   */
  appendPcm(data: Buffer): AudioChunk | null {
    this.chunks.push(data);
    this.totalBytes += data.length;

    if (this.totalBytes >= MAX_BYTES) {
      return this.flush();
    }
    return null;
  }

  /**
   * Flush whatever audio is accumulated, regardless of duration.
   * Returns null if no audio has been buffered.
   */
  flush(): AudioChunk | null {
    if (this.totalBytes === 0) {
      return null;
    }

    const pcmBuffer = Buffer.concat(this.chunks);
    const endTime = Date.now();
    const chunk: AudioChunk = {
      userId: this.userId,
      pcmBuffer,
      startTime: this.startTime,
      endTime,
    };

    // Reset
    this.chunks = [];
    this.totalBytes = 0;
    this.startTime = Date.now();

    return chunk;
  }

  hasData(): boolean {
    return this.totalBytes > 0;
  }
}
