import { Command } from "commander";
import {
  parseBoolean,
  parseNonNegativeInteger,
  parsePositiveInteger,
  readJsonFile,
  standardQueryOptions,
  type CliContext
} from "../cli/context.js";
import { registerFirewallCommands } from "./firewall.js";

export function registerRcsCommands(program: Command, ctx: CliContext) {
  const rcs = program.command("rcs").description("Manage RainYun cloud servers");

  rcs
    .command("list")
    .description("List cloud servers")
    .option("--is-rgpu", "include RGPU servers")
    .option("--options <query>", "RainYun API options query")
    .action(async (options) => {
      const result = await ctx.withSpinner("Fetching cloud servers", () =>
        ctx.request({
          method: "GET",
          path: "/product/rcs",
          query: { options: standardQueryOptions(options.options), is_rgpu: options.isRgpu || undefined }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  rcs
    .command("detail")
    .description("Show cloud server details")
    .argument("<id>", "RainYun server ID")
    .action(async (id) => {
      const result = await ctx.withSpinner("Fetching server details", () =>
        ctx.request({ method: "GET", path: `/product/rcs/${id}/` })
      );
      ctx.output(result, ctx.program.opts());
    });

  rcs
    .command("plans")
    .description("Get RCS price or plan data")
    .option("--scene <scene>", "pricing scene", "renew")
    .option("--product-id <id>", "product ID for renew or upgrade pricing")
    .option("--duration <months>", "duration in months", "1")
    .option("--coupon-id <id>", "coupon ID", "0")
    .action(async (options) => {
      const result = await ctx.withSpinner("Fetching RCS pricing", () =>
        ctx.request({
          method: "GET",
          path: "/product/rcs/price",
          query: {
            scene: options.scene,
            product_id: options.productId,
            duration: parsePositiveInteger("duration", options.duration),
            with_coupon_id: parseNonNegativeInteger("coupon-id", options.couponId),
            is_old: true
          }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  rcs
    .command("os")
    .description("List RCS OS images from a known endpoint when available")
    .option("--file <path>", "JSON body for API variants that require filters")
    .action(async (options) => {
      const body = options.file ? await readJsonFile(options.file) : undefined;
      const result = await ctx.withSpinner("Fetching RCS OS images", () =>
        ctx.request({ method: body ? "POST" : "GET", path: "/product/rcs/os", body })
      );
      ctx.output(result, ctx.program.opts());
    });

  rcs
    .command("create")
    .description("Create an RCS server from a JSON request body")
    .requiredOption("--file <path>", "JSON file matching RainYun RCS create body")
    .option("-y, --yes", "skip confirmation")
    .action(async (options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "create",
        message: "Type create to create a billable RCS server",
        automationHint: "Missing confirmation. Re-run with --yes to create the RCS server in automation."
      });
      const result = await ctx.withSpinner("Creating RCS server", async () =>
        ctx.request({ method: "POST", path: "/product/rcs/", body: await readJsonFile(options.file) })
      );
      ctx.output(result, ctx.program.opts());
    });

  for (const [command, path, label, confirmation] of [
    ["reboot", "reboot", "Rebooting server", "reboot"],
    ["poweron", "start", "Powering on server", "poweron"],
    ["poweroff", "stop", "Powering off server", "poweroff"]
  ] as const) {
    rcs
      .command(command)
      .description(`${command} a cloud server`)
      .argument("<id>", "RainYun server ID")
      .option("-y, --yes", "skip confirmation")
      .action(async (id, options) => {
        await ctx.confirm({
          confirmed: options.yes,
          expected: confirmation,
          message: `Type ${confirmation} to ${command} server ${id}`,
          automationHint: `Missing confirmation. Re-run with --yes to ${command} in automation.`
        });
        const result = await ctx.withSpinner(label, () =>
          ctx.request({ method: "POST", path: `/product/rcs/${id}/${path}` })
        );
        ctx.output(result, ctx.program.opts());
      });
  }

  rcs
    .command("free")
    .description("Release an RCS server")
    .argument("<id>", "RainYun server ID")
    .option("-y, --yes", "skip confirmation")
    .action(async (id, options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "free",
        message: `Type free to release RCS server ${id}`,
        automationHint: "Missing confirmation. Re-run with --yes to release the RCS server in automation."
      });
      const result = await ctx.withSpinner("Releasing RCS server", () =>
        ctx.request({ method: "POST", path: `/product/rcs/${id}/free` })
      );
      ctx.output(result, ctx.program.opts());
    });

  rcs
    .command("renew")
    .description("Renew an RCS server")
    .argument("<id>", "RainYun server ID")
    .requiredOption("--duration <months>", "duration in months")
    .option("--coupon-id <id>", "coupon ID", "0")
    .option("-y, --yes", "skip confirmation")
    .action(async (id, options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "renew",
        message: `Type renew to renew RCS server ${id}`,
        automationHint: "Missing confirmation. Re-run with --yes to renew the RCS server in automation."
      });
      const result = await ctx.withSpinner("Renewing RCS server", () =>
        ctx.request({
          method: "POST",
          path: `/product/rcs/${id}/renew/`,
          body: {
            duration: parsePositiveInteger("duration", options.duration),
            with_coupon_id: parseNonNegativeInteger("coupon-id", options.couponId)
          }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  rcs
    .command("renew-option")
    .description("Set RCS auto-renew option")
    .argument("<id>", "RainYun server ID")
    .requiredOption("--auto <true|false>", "enable or disable auto-renew")
    .action(async (id, options) => {
      const result = await ctx.withSpinner("Updating RCS renew option", () =>
        ctx.request({
          method: "POST",
          path: `/product/rcs/${id}/renew/option`,
          body: { auto_renew: parseBoolean("auto", options.auto) }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  registerFirewallCommands(rcs.command("firewall").description("Manage RCS firewall rules"), ctx, "rcs");
  registerFirewallCommands(program.command("firewall").description("Manage RainYun RCS firewall rules"), ctx, "rcs");
}
