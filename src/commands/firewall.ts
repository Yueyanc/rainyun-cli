import { Command } from "commander";
import {
  parsePositiveInteger,
  requireChoice,
  standardQueryOptions,
  type CliContext
} from "../cli/context.js";

const firewallActions = ["ACCEPT", "DROP"] as const;
const firewallProtocols = ["tcp", "udp", "icmp"] as const;

export function registerFirewallCommands(firewall: Command, ctx: CliContext, product = "rcs") {
  firewall
    .command("list")
    .description(`List ${product.toUpperCase()} firewall rules`)
    .argument("<id>", `${product.toUpperCase()} product ID`)
    .option("--options <query>", "RainYun API options query")
    .action(async (id, options) => {
      const result = await ctx.withSpinner("Fetching firewall rules", () =>
        ctx.request({
          method: "GET",
          path: `/product/${product}/${id}/firewall/rule`,
          query: { options: standardQueryOptions(options.options) }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  firewall
    .command("add")
    .description(`Create a ${product.toUpperCase()} firewall rule`)
    .argument("<id>", `${product.toUpperCase()} product ID`)
    .requiredOption("--action <action>", "rule action: ACCEPT or DROP")
    .requiredOption("--protocol <protocol>", "rule protocol: tcp, udp, or icmp")
    .requiredOption("--dest-port <port>", "destination port, range, or comma-separated ports")
    .option("--source-address <address>", "source address, CIDR, range, or comma-separated addresses", "0.0.0.0/0")
    .option("--source-port <port>", "source port, range, or comma-separated ports", "")
    .option("--description <text>", "rule description", "")
    .option("--disable", "create the rule disabled")
    .action(async (id, options) => {
      const result = await ctx.withSpinner("Creating firewall rule", () =>
        ctx.request({
          method: "POST",
          path: `/product/${product}/${id}/firewall/rule`,
          body: buildFirewallRuleBody(options)
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  firewall
    .command("update")
    .description(`Update a ${product.toUpperCase()} firewall rule`)
    .argument("<id>", `${product.toUpperCase()} product ID`)
    .argument("<rule-id>", "firewall rule ID")
    .requiredOption("--action <action>", "rule action: ACCEPT or DROP")
    .requiredOption("--protocol <protocol>", "rule protocol: tcp, udp, or icmp")
    .requiredOption("--dest-port <port>", "destination port, range, or comma-separated ports")
    .option("--source-address <address>", "source address, CIDR, range, or comma-separated addresses", "0.0.0.0/0")
    .option("--source-port <port>", "source port, range, or comma-separated ports", "")
    .option("--description <text>", "rule description", "")
    .option("--enable", "enable the rule")
    .option("--disable", "disable the rule")
    .action(async (id, ruleId, options) => {
      const result = await ctx.withSpinner("Updating firewall rule", () =>
        ctx.request({
          method: "POST",
          path: `/product/${product}/${id}/firewall/rule`,
          body: buildFirewallRuleBody(options, ruleId)
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  firewall
    .command("delete")
    .alias("remove")
    .description(`Delete a ${product.toUpperCase()} firewall rule`)
    .argument("<id>", `${product.toUpperCase()} product ID`)
    .argument("<rule-id>", "firewall rule ID")
    .option("-y, --yes", "skip confirmation")
    .action(async (id, ruleId, options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "delete",
        message: `Type delete to remove firewall rule ${ruleId} from ${product.toUpperCase()} ${id}`,
        automationHint: "Missing confirmation. Re-run with --yes to delete the firewall rule in automation."
      });

      const result = await ctx.withSpinner("Deleting firewall rule", () =>
        ctx.request({ method: "DELETE", path: `/product/${product}/${id}/firewall/rule/${ruleId}` })
      );
      ctx.output(result, ctx.program.opts());
    });
}

function buildFirewallRuleBody(options: Record<string, unknown>, ruleId?: string) {
  return {
    action: requireChoice("action", String(options.action).toUpperCase(), firewallActions),
    description: String(options.description || ""),
    dest_port: String(options.destPort || ""),
    id: ruleId === undefined ? 0 : parsePositiveInteger("rule-id", ruleId),
    is_enable: options.disable ? false : options.enable ? true : true,
    protocol: requireChoice("protocol", String(options.protocol).toLowerCase(), firewallProtocols),
    source_address: String(options.sourceAddress || "0.0.0.0/0"),
    source_port: String(options.sourcePort || "")
  };
}
