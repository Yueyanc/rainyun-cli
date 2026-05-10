import { input, password } from "@inquirer/prompts";
import { Command } from "commander";
import { clearConfig, configPath, loadConfig, resolveConfig, saveConfig } from "../config.js";
import { CliError } from "../errors.js";
import { maskSecret, success } from "../output.js";
import type { CliContext } from "../cli/context.js";

export function registerAuthCommands(program: Command, ctx: CliContext) {
  const auth = program.command("auth").description("Manage RainYun credentials");

  auth
    .command("login")
    .description("Store a RainYun API key in local config")
    .option("--api-key <key>", "RainYun API key")
    .option("--base-url <url>", "API base URL", "https://api.v2.rainyun.com")
    .action(async (options) => {
      const apiKey =
        options.apiKey ||
        (process.stdin.isTTY
          ? await password({ message: "RainYun API key", mask: "*" })
          : undefined);

      if (!apiKey) {
        throw new CliError(
          "Missing API key. Pass --api-key, set RAINYUN_API_KEY, or run interactively.",
          2
        );
      }

      const baseUrl =
        options.baseUrl ||
        (process.stdin.isTTY
          ? await input({ message: "API base URL", default: "https://api.v2.rainyun.com" })
          : "https://api.v2.rainyun.com");

      await saveConfig({ apiKey, baseUrl });
      success(`Saved credentials to ${configPath()}.`, ctx.program.opts());
    });

  auth
    .command("status")
    .description("Show credential status")
    .action(async () => {
      const config = await resolveConfig();
      ctx.output(
        {
          authenticated: Boolean(config.apiKey),
          source: config.source,
          apiKey: config.apiKey ? maskSecret(config.apiKey) : null,
          baseUrl: config.baseUrl,
          configPath: configPath()
        },
        ctx.program.opts()
      );
    });

  auth
    .command("logout")
    .description("Remove local credentials")
    .action(async () => {
      await clearConfig();
      success(`Removed credentials from ${configPath()}.`, ctx.program.opts());
    });
}

export function registerConfigCommands(program: Command, ctx: CliContext) {
  const config = program.command("config").description("Manage rainyun-cli config");

  config
    .command("path")
    .description("Print local config path")
    .action(() => ctx.output(configPath(), ctx.program.opts()));

  config
    .command("get")
    .description("Read a config value")
    .argument("<key>", "apiKey or baseUrl")
    .action(async (key) => {
      const local = await loadConfig();
      if (key !== "apiKey" && key !== "baseUrl") {
        throw new CliError("Unknown config key. Use apiKey or baseUrl.", 2);
      }
      const typedKey = key as "apiKey" | "baseUrl";
      const value = typedKey === "apiKey" && local.apiKey ? maskSecret(local.apiKey) : local[typedKey];
      ctx.output({ key, value: value ?? null }, ctx.program.opts());
    });

  config
    .command("set")
    .description("Set a config value")
    .argument("<key>", "apiKey or baseUrl")
    .argument("<value>", "config value")
    .action(async (key, value) => {
      if (key !== "apiKey" && key !== "baseUrl") {
        throw new CliError("Unknown config key. Use apiKey or baseUrl.", 2);
      }
      const local = await loadConfig();
      await saveConfig({ ...local, [key]: value });
      success(`Updated ${key} in ${configPath()}.`, ctx.program.opts());
    });
}
