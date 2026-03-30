import OpenAI, { toFile } from "openai";

export class TranscriptionService {
  private client: OpenAI;

  constructor(apiKey: string) {
    this.client = new OpenAI({ apiKey });
  }

  async transcribe(wavBuffer: Buffer, language = "en"): Promise<string> {
    const file = await toFile(wavBuffer, "audio.wav", { type: "audio/wav" });

    const response = await this.client.audio.transcriptions.create({
      model: "whisper-1",
      file,
      response_format: "text",
      language,
    });

    return response as unknown as string;
  }
}
