import { REST, Routes } from "discord.js";
import { config } from "../config.js";
import { commands } from "../commands/index.js";

const rest = new REST({ version: "10" }).setToken(config.discordToken);

const commandData = [...commands.values()].map((cmd) => cmd.data.toJSON());

console.log(`Registering ${commandData.length} slash commands...`);

try {
  await rest.put(Routes.applicationCommands(config.discordClientId), {
    body: commandData,
  });
  console.log("Slash commands registered successfully.");
} catch (error) {
  console.error("Failed to register slash commands:", error);
  process.exit(1);
}
