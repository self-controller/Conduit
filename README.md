# Conduit - Discord Meeting Bot

A Discord bot that joins voice channels, transcribes meetings using OpenAI Whisper, and generates structured meeting notes using Claude AI.

## Features

- Join voice channels and record audio per-speaker
- Real-time transcription via OpenAI Whisper API
- AI-generated meeting notes with summary, key decisions, and action items via Claude API
- Slash commands: `/join`, `/leave`, `/notes`, `/status`

## Setup

1. Clone the repo and install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   ```

   Required environment variables:
   - `DISCORD_TOKEN` - Discord bot token
   - `DISCORD_CLIENT_ID` - Discord application client ID
   - `OPENAI_API_KEY` - OpenAI API key (for Whisper transcription)
   - `ANTHROPIC_API_KEY` - Anthropic API key (for Claude meeting notes)

3. Register slash commands with Discord:
   ```bash
   npm run deploy-commands
   ```

4. Start the bot:
   ```bash
   npm run dev
   ```

## Commands

| Command | Description |
|---------|-------------|
| `/join` | Join your voice channel and start recording |
| `/leave` | Leave the voice channel and generate meeting notes |
| `/notes` | View the current transcription |
| `/status` | Check if the bot is currently recording |

## Building

```bash
npm run build
npm start
```
