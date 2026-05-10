import { Command } from "commander";
import { configPath, loadConfig, resolveConfig } from "../config.js";
import { CliError } from "../errors.js";
import { standardQueryOptions } from "../cli/context.js";
import type { CliContext } from "../cli/context.js";

export function registerSystemCommands(program: Command, ctx: CliContext) {
  program
    .command("doctor")
    .description("Check local rainyun-cli configuration")
    .action(async () => {
      const resolved = await resolveConfig();
      const local = await loadConfig();
      ctx.output(
        {
          node: process.version,
          bun: process.versions.bun ?? null,
          configPath: configPath(),
          hasEnvApiKey: Boolean(process.env.RAINYUN_API_KEY),
          hasConfigApiKey: Boolean(local.apiKey),
          baseUrl: resolved.baseUrl
        },
        ctx.program.opts()
      );
    });

  program
    .command("status")
    .description("Check RainYun platform status")
    .action(async () => {
      const result = await ctx.withSpinner("Fetching RainYun platform status", () =>
        ctx.request({
          method: "GET",
          path: "/status",
          query: { options: standardQueryOptions() },
          requiresAuth: false
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  program
    .command("raw")
    .description("Call a RainYun API endpoint directly")
    .argument("<method>", "HTTP method, for example GET")
    .argument("<path>", "API path, for example /product/rcs/")
    .option("--body <json>", "JSON request body")
    .action(async (method, path, options) => {
      let body: unknown;
      if (options.body) {
        try {
          body = JSON.parse(options.body);
        } catch {
          throw new CliError("Invalid JSON body. Pass a valid JSON string to --body.", 2);
        }
      }

      const result = await ctx.withSpinner(`Calling ${method.toUpperCase()} ${path}`, () =>
        ctx.request({ method: method.toUpperCase(), path, body })
      );
      ctx.output(result, ctx.program.opts());
    });

  program
    .command("completion")
    .description("Print shell completion setup guidance")
    .argument("[shell]", "bash, zsh, or fish")
    .action((shell) => {
      const message =
        shell === "bash"
          ? "rainyun --help > /dev/null # commander completion generation is planned"
          : shell === "zsh"
            ? "rainyun --help > /dev/null # commander completion generation is planned"
            : shell === "fish"
              ? "rainyun --help > /dev/null # commander completion generation is planned"
              : "Completion generation is planned. Supported shells will be bash, zsh, and fish.";
      ctx.output(message, ctx.program.opts());
    });
}
