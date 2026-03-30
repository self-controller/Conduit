import type { Command } from "../types.js";
import { join } from "./join.js";
import { leave } from "./leave.js";
import { notes } from "./notes.js";
import { status } from "./status.js";

export const commands = new Map<string, Command>([
  [join.data.name, join],
  [leave.data.name, leave],
  [notes.data.name, notes],
  [status.data.name, status],
]);
