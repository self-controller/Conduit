import "dotenv/config";

interface Config {
  discordToken: string;
  discordClientId: string;
  openaiApiKey: string;
  anthropicApiKey: string;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config: Config = Object.freeze({
  discordToken: requireEnv("DISCORD_TOKEN"),
  discordClientId: requireEnv("DISCORD_CLIENT_ID"),
  openaiApiKey: requireEnv("OPENAI_API_KEY"),
  anthropicApiKey: requireEnv("ANTHROPIC_API_KEY"),
});
