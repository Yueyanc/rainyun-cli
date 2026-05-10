#!/usr/bin/env node
import { Command } from "commander";
import { createCliContext } from "./cli/context.js";
import { isCliError } from "./errors.js";
import { fatal } from "./output.js";
import { registerAuthCommands, registerConfigCommands } from "./commands/auth.js";
import { registerProductCommands } from "./commands/products.js";
import { registerRcaCommands } from "./commands/rca.js";
import { registerRcsCommands } from "./commands/rcs.js";
import { registerSystemCommands } from "./commands/system.js";

const program = new Command();

program
  .name("rainyun")
  .description("Manage RainYun cloud resources from your terminal.")
  .version("0.1.0")
  .option("--json", "print machine-readable JSON")
  .option("--verbose", "show verbose diagnostic output")
  .option("--quiet", "suppress non-data output");

const ctx = createCliContext(program);

registerAuthCommands(program, ctx);
registerConfigCommands(program, ctx);
registerRcsCommands(program, ctx);
registerRcaCommands(program, ctx);
registerProductCommands(program, ctx);
registerSystemCommands(program, ctx);

program.exitOverride();

try {
  await program.parseAsync(process.argv);
} catch (error) {
  if (isCliError(error)) {
    fatal(error.message);
    process.exit(error.exitCode);
  }

  if (error instanceof Error && error.name === "CommanderError") {
    process.exit((error as { exitCode?: number }).exitCode ?? 2);
  }

  const detail = error instanceof Error ? error.message : String(error);
  fatal(`rainyun-cli crashed unexpectedly. Re-run with --verbose and open an issue with details: ${detail}`);
  process.exit(1);
}
