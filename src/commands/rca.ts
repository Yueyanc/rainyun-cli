import { Command } from "commander";
import {
  collectOption,
  parseNonNegativeInteger,
  parsePositiveInteger,
  readJsonFile,
  readTextFile,
  requireChoice,
  standardQueryOptions,
  type CliContext
} from "../cli/context.js";

export function registerRcaCommands(program: Command, ctx: CliContext) {
  const rca = program.command("rca").description("Manage RainYun Cloud Apps");

  rca
    .command("regions")
    .description("List RCA regions")
    .action(async () => outputRequest(ctx, "Fetching RCA regions", "GET", "/product/rca/region"));

  rca
    .command("activate")
    .description("Activate RCA in a region")
    .requiredOption("--region-id <id>", "RCA region ID")
    .action(async (options) => {
      const result = await ctx.withSpinner("Activating RCA", () =>
        ctx.request({
          method: "POST",
          path: "/product/rca/activate",
          body: { region_id: parsePositiveInteger("region-id", options.regionId) }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  registerRcaProjects(rca, ctx);
  registerRcaRaindrops(rca, ctx);
  registerRcaTemplates(rca, ctx);
}

function registerRcaProjects(rca: Command, ctx: CliContext) {
  const projects = rca.command("projects").description("Manage RCA projects");

  projects
    .command("list")
    .description("List RCA projects")
    .option("--options <query>", "RainYun API options query")
    .option("--no-metrics", "skip metrics in the API response")
    .action(async (options) => {
      const result = await ctx.withSpinner("Fetching RCA projects", () =>
        ctx.request({
          method: "GET",
          path: "/product/rca/project/",
          query: { no_metrics: options.metrics === false, options: standardQueryOptions(options.options) }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  projects
    .command("create")
    .description("Create an RCA project")
    .requiredOption("--name <name>", "project name")
    .requiredOption("--region-id <id>", "RCA region ID")
    .requiredOption("--disk-size <gb>", "project disk size in GiB")
    .option("--charge-type <type>", "billing mode", "elastic")
    .option("--cpu-limit <millicores>", "CPU limit in millicores, used by package mode", "0")
    .option("--memory-limit <mib>", "memory limit in MiB, used by package mode", "0")
    .option("--ipv4-count <count>", "IPv4 address count", "0")
    .option("--ipv6-count <count>", "IPv6 address count", "0")
    .option("-y, --yes", "skip confirmation")
    .action(async (options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "create",
        message: "Type create to create a billable RCA project",
        automationHint: "Missing confirmation. Re-run with --yes to create the RCA project in automation."
      });
      const result = await ctx.withSpinner("Creating RCA project", () =>
        ctx.request({
          method: "POST",
          path: "/product/rca/project/",
          body: {
            charge_type: String(options.chargeType),
            cpu_limit: parseNonNegativeInteger("cpu-limit", options.cpuLimit),
            disk_size: parsePositiveInteger("disk-size", options.diskSize),
            ipv4_count: parseNonNegativeInteger("ipv4-count", options.ipv4Count),
            ipv6_count: parseNonNegativeInteger("ipv6-count", options.ipv6Count),
            memory_limit: parseNonNegativeInteger("memory-limit", options.memoryLimit),
            name: String(options.name),
            region_id: parsePositiveInteger("region-id", options.regionId)
          }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  projects
    .command("detail")
    .description("Show RCA project details")
    .argument("<id>", "RCA project ID")
    .action(async (id) => outputRequest(ctx, "Fetching RCA project details", "GET", `/product/rca/project/${id}/`));

  projects
    .command("destroy")
    .description("Destroy an RCA project")
    .argument("<id>", "RCA project ID")
    .option("-y, --yes", "skip confirmation")
    .action(async (id, options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "destroy",
        message: `Type destroy to delete RCA project ${id}`,
        automationHint: "Missing confirmation. Re-run with --yes to destroy the RCA project in automation."
      });
      await outputRequest(ctx, "Destroying RCA project", "DELETE", `/product/rca/project/${id}/`);
    });

  projects
    .command("metrics")
    .description("Fetch RCA project metrics")
    .argument("<id>", "RCA project ID")
    .requiredOption("--start <timestamp>", "start Unix timestamp")
    .requiredOption("--end <timestamp>", "end Unix timestamp")
    .action(async (id, options) => {
      const result = await ctx.withSpinner("Fetching RCA project metrics", () =>
        ctx.request({
          method: "GET",
          path: `/product/rca/project/${id}/metrics`,
          query: {
            start_time: parsePositiveInteger("start", options.start),
            end_time: parsePositiveInteger("end", options.end)
          }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  projects
    .command("disk-expand")
    .description("Expand an RCA project disk")
    .argument("<id>", "RCA project ID")
    .requiredOption("--size <gb>", "new disk size in GiB")
    .option("-y, --yes", "skip confirmation")
    .action(async (id, options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "expand",
        message: `Type expand to resize RCA project ${id} disk`,
        automationHint: "Missing confirmation. Re-run with --yes to expand the RCA project disk in automation."
      });
      const result = await ctx.withSpinner("Expanding RCA project disk", () =>
        ctx.request({
          method: "POST",
          path: `/product/rca/project/${id}/disk_expand`,
          body: { new_disk_size: parsePositiveInteger("size", options.size) }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  const ip = projects.command("ip").description("Manage RCA project IP addresses");
  ip.command("list").argument("<id>").description("List RCA project IP addresses").action((id) =>
    outputRequest(ctx, "Fetching RCA project IP addresses", "GET", `/product/rca/project/${id}/eip`)
  );
  ip.command("add")
    .description("Add IP addresses to an RCA project")
    .argument("<id>")
    .option("--ipv4-count <count>", "IPv4 address count", "0")
    .option("--ipv6-count <count>", "IPv6 address count", "0")
    .action(async (id, options) => {
      const result = await ctx.withSpinner("Adding RCA project IP addresses", () =>
        ctx.request({
          method: "POST",
          path: `/product/rca/project/${id}/eip`,
          body: {
            ipv4_count: parseNonNegativeInteger("ipv4-count", options.ipv4Count),
            ipv6_count: parseNonNegativeInteger("ipv6-count", options.ipv6Count)
          }
        })
      );
      ctx.output(result, ctx.program.opts());
    });
  ip.command("remove")
    .description("Remove an IP address from an RCA project")
    .argument("<id>")
    .argument("<ip-id>")
    .option("-y, --yes", "skip confirmation")
    .action(async (id, ipId, options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "remove",
        message: `Type remove to detach RCA project IP ${ipId} from project ${id}`,
        automationHint: "Missing confirmation. Re-run with --yes to remove the RCA project IP in automation."
      });
      const result = await ctx.withSpinner("Removing RCA project IP address", () =>
        ctx.request({
          method: "DELETE",
          path: `/product/rca/project/${id}/eip`,
          body: { ip_id: parsePositiveInteger("ip-id", ipId) }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  projects
    .command("sftp")
    .description("Set RCA project SFTP credentials")
    .argument("<id>")
    .requiredOption("--username <name>", "SFTP username")
    .requiredOption("--password <password>", "SFTP password")
    .action(async (id, options) => {
      const result = await ctx.withSpinner("Updating RCA project SFTP settings", () =>
        ctx.request({
          method: "PATCH",
          path: `/product/rca/project/${id}/sftp`,
          body: { username: String(options.username), password: String(options.password) }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  projects
    .command("backup-target")
    .description("Set RCA project backup target")
    .argument("<id>")
    .requiredOption("--type <type>", "backup target type: local or s3")
    .option("--s3-endpoint <url>", "S3 endpoint")
    .option("--s3-bucket <name>", "S3 bucket")
    .option("--s3-access-key <key>", "S3 access key")
    .option("--s3-secret-key <key>", "S3 secret key")
    .option("--s3-backup-directory <dir>", "S3 backup directory", "")
    .action(async (id, options) => {
      const result = await ctx.withSpinner("Updating RCA project backup target", () =>
        ctx.request({
          method: "PATCH",
          path: `/product/rca/project/${id}/backup_target`,
          body: {
            target_type: requireChoice("type", String(options.type), ["local", "s3"] as const),
            s3_endpoint: String(options.s3Endpoint || ""),
            s3_bucket: String(options.s3Bucket || ""),
            s3_access_key: String(options.s3AccessKey || ""),
            s3_secret_key: String(options.s3SecretKey || ""),
            s3_backup_directory: String(options.s3BackupDirectory || "")
          }
        })
      );
      ctx.output(result, ctx.program.opts());
    });
}

function registerRcaRaindrops(rca: Command, ctx: CliContext) {
  const raindrop = rca.command("raindrop").description("Manage RCA raindrops");
  raindrop.command("balance").description("Show RCA raindrop balance").action(() =>
    outputRequest(ctx, "Fetching RCA raindrop balance", "GET", "/product/rca/raindrop")
  );
  raindrop.command("usage").description("Show RCA raindrop usage").action(() =>
    outputRequest(ctx, "Fetching RCA raindrop usage", "GET", "/product/rca/raindrop/usage")
  );
  raindrop.command("plans").description("List RCA raindrop plans").action(() =>
    outputRequest(ctx, "Fetching RCA raindrop plans", "GET", "/product/rca/raindrop/plans")
  );
  raindrop
    .command("consume-log")
    .description("List RCA raindrop consume log")
    .option("--options <query>", "RainYun API options query")
    .action(async (options) => {
      const result = await ctx.withSpinner("Fetching RCA raindrop consume log", () =>
        ctx.request({
          method: "GET",
          path: "/product/rca/raindrop/consume_log",
          query: { options: standardQueryOptions(options.options) }
        })
      );
      ctx.output(result, ctx.program.opts());
    });
  raindrop
    .command("buy")
    .description("Buy RCA raindrops")
    .requiredOption("--plan-id <id>", "raindrop plan ID")
    .option("--coupon-id <id>", "coupon ID", "0")
    .option("-y, --yes", "skip confirmation")
    .action(async (options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "buy",
        message: `Type buy to purchase RCA raindrop plan ${options.planId}`,
        automationHint: "Missing confirmation. Re-run with --yes to buy RCA raindrops in automation."
      });
      const result = await ctx.withSpinner("Buying RCA raindrops", () =>
        ctx.request({
          method: "POST",
          path: "/product/rca/raindrop",
          body: {
            plan_id: parsePositiveInteger("plan-id", options.planId),
            with_coupon_id: parseNonNegativeInteger("coupon-id", options.couponId)
          }
        })
      );
      ctx.output(result, ctx.program.opts());
    });
}

function registerRcaTemplates(rca: Command, ctx: CliContext) {
  const templates = rca.command("app-template").description("Manage RCA app templates");

  templates
    .command("create")
    .description("Create an RCA app template")
    .requiredOption("--name <name>", "template machine name")
    .requiredOption("--title <title>", "template display title")
    .requiredOption("--description <text>", "template description")
    .option("--website <url>", "official website", "")
    .option("--project-link <url>", "project link", "")
    .option("--readme <path>", "markdown readme file")
    .option("--tag <tag>", "template tag; may be repeated", collectOption, [])
    .option("--cross-version-update", "allow cross-version updates")
    .option("--disable-update", "disable installed app update checks")
    .action(async (options) => {
      const result = await ctx.withSpinner("Creating RCA app template", async () =>
        ctx.request({
          method: "POST",
          path: "/product/rca/appstore/",
          body: {
            cross_version_update: Boolean(options.crossVersionUpdate),
            description: String(options.description),
            disable_update: Boolean(options.disableUpdate),
            logo: "",
            name: String(options.name),
            project_link: String(options.projectLink || ""),
            readme: options.readme ? await readTextFile(options.readme) : "",
            tags: options.tag,
            title: String(options.title),
            website: String(options.website || "")
          }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  templates
    .command("version-create")
    .description("Create an RCA app template version from a JSON request body")
    .argument("<template-id>", "RCA app template ID")
    .requiredOption("--file <path>", "JSON file matching the RCA template version API body")
    .action(async (templateId, options) => {
      const result = await ctx.withSpinner("Creating RCA app template version", async () =>
        ctx.request({
          method: "POST",
          path: `/product/rca/appstore/${templateId}/release`,
          body: await readJsonFile(options.file)
        })
      );
      ctx.output(result, ctx.program.opts());
    });
}

async function outputRequest(
  ctx: CliContext,
  label: string,
  method: string,
  path: string,
  body?: unknown
) {
  const result = await ctx.withSpinner(label, () => ctx.request({ method, path, body }));
  ctx.output(result, ctx.program.opts());
}
