import Anthropic from "@anthropic-ai/sdk";
import type { MeetingNotes, TranscriptionSegment } from "../types.js";

export class SummarizationService {
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async summarize(
    segments: TranscriptionSegment[],
    durationMs: number
  ): Promise<MeetingNotes> {
    const transcript = segments
      .map(
        (s) =>
          `[${new Date(s.startTime).toLocaleTimeString()}] ${s.speakerDisplayName}: ${s.text}`
      )
      .join("\n");

    const participants = [...new Set(segments.map((s) => s.speakerDisplayName))];

    const durationMinutes = Math.round(durationMs / 60000);
    const durationStr =
      durationMinutes >= 60
        ? `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`
        : `${durationMinutes}m`;

    const response = await this.client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: `You are a meeting notes assistant. Given the following meeting transcript, produce structured meeting notes.

Respond with ONLY valid JSON matching this exact schema:
{
  "title": "string - a brief descriptive title for the meeting",
  "summary": "string - 2-4 sentence summary of the meeting",
  "keyDecisions": ["string - each key decision made"],
  "actionItems": [{"assignee": "string - person name", "task": "string - what they need to do"}]
}

If there are no key decisions, use an empty array.
If there are no action items, use an empty array.

Transcript:
${transcript}`,
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type from Claude API");
    }

    const parsed = JSON.parse(content.text) as {
      title: string;
      summary: string;
      keyDecisions: string[];
      actionItems: { assignee: string; task: string }[];
    };

    return {
      title: parsed.title,
      date: new Date().toLocaleDateString(),
      duration: durationStr,
      participants,
      summary: parsed.summary,
      keyDecisions: parsed.keyDecisions,
      actionItems: parsed.actionItems,
      fullTranscript: transcript,
    };
  }
}
