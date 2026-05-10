import { Command } from "commander";
import {
  parseBoolean,
  parseNonNegativeInteger,
  parsePositiveInteger,
  readJsonFile,
  readTextFile,
  standardQueryOptions,
  unsupported,
  type CliContext
} from "../cli/context.js";
import { registerFirewallCommands } from "./firewall.js";

export function registerProductCommands(program: Command, ctx: CliContext) {
  registerAccountAndBilling(program, ctx);
  registerRenewCommands(program, ctx);
  registerSimpleComputeProduct(program, ctx, {
    name: "rgs",
    title: "RainYun game servers",
    lifecycle: { start: "start", stop: "stop", restart: "reboot" },
    firewall: true
  });
  registerSimpleComputeProduct(program, ctx, {
    name: "rvh",
    title: "RainYun virtual hosts",
    lifecycle: {}
  });
  registerSimpleComputeProduct(program, ctx, {
    name: "rbm",
    title: "RainYun bare metal servers",
    lifecycle: { poweron: "start", poweroff: "stop", reboot: "reboot" }
  });
  registerRosCommands(program, ctx);
  registerCdnCommands(program, ctx);
  registerDomainCommands(program, ctx);
  registerSslCommands(program, ctx);
}

function registerAccountAndBilling(program: Command, ctx: CliContext) {
  const account = program.command("account").description("Manage RainYun account information");
  account.command("show").description("Show account overview").action(() =>
    unsupported("Account overview", "rainyun raw GET /user/")
  );

  const billing = program.command("billing").description("Manage RainYun billing information");
  billing.command("balance").description("Show billing balance").action(() =>
    unsupported("Billing balance", "rainyun raw GET /user/balance")
  );
  billing
    .command("coupons")
    .description("List coupons")
    .option("--options <query>", "RainYun API options query")
    .action(async (options) => {
      const result = await ctx.withSpinner("Fetching coupons", () =>
        ctx.request({
          method: "GET",
          path: "/user/coupon",
          query: { options: standardQueryOptions(options.options) }
        })
      );
      ctx.output(result, ctx.program.opts());
    });
}

function registerRenewCommands(program: Command, ctx: CliContext) {
  const renew = program.command("renew").description("Renew RainYun products");
  renew
    .command("points")
    .description("Renew a product with points")
    .argument("<type>", "product type: rvh, rcs, rgs, rbm, ros, or rcdn")
    .argument("<id>", "product ID")
    .requiredOption("--days <days>", "renew days")
    .option("-y, --yes", "skip confirmation")
    .action(async (type, id, options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "renew",
        message: `Type renew to renew ${type} ${id} with points`,
        automationHint: "Missing confirmation. Re-run with --yes to renew with points in automation."
      });
      const result = await ctx.withSpinner("Renewing with points", () =>
        ctx.request({
          method: "POST",
          path: "/product/point_renew",
          body: {
            product_type: type,
            product_id: parsePositiveInteger("id", id),
            duration: parsePositiveInteger("days", options.days)
          }
        })
      );
      ctx.output(result, ctx.program.opts());
    });
}

type SimpleProductOptions = {
  name: string;
  title: string;
  lifecycle: Record<string, string>;
  firewall?: boolean;
};

function registerSimpleComputeProduct(program: Command, ctx: CliContext, product: SimpleProductOptions) {
  const cmd = program.command(product.name).description(`Manage ${product.title}`);

  cmd
    .command("list")
    .description(`List ${product.name.toUpperCase()} products`)
    .option("--options <query>", "RainYun API options query")
    .action(async (options) => {
      const result = await ctx.withSpinner(`Fetching ${product.name.toUpperCase()} products`, () =>
        ctx.request({
          method: "GET",
          path: `/product/${product.name}/`,
          query: { options: standardQueryOptions(options.options) }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  cmd
    .command("detail")
    .description(`Show ${product.name.toUpperCase()} product details`)
    .argument("<id>", "product ID")
    .action(async (id) => {
      const result = await ctx.withSpinner(`Fetching ${product.name.toUpperCase()} details`, () =>
        ctx.request({ method: "GET", path: `/product/${product.name}/${id}/` })
      );
      ctx.output(result, ctx.program.opts());
    });

  cmd
    .command("create")
    .description(`Create ${product.name.toUpperCase()} product from a JSON request body`)
    .requiredOption("--file <path>", "JSON request body")
    .option("-y, --yes", "skip confirmation")
    .action(async (options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "create",
        message: `Type create to create a billable ${product.name.toUpperCase()} product`,
        automationHint: `Missing confirmation. Re-run with --yes to create ${product.name.toUpperCase()} in automation.`
      });
      const result = await ctx.withSpinner(`Creating ${product.name.toUpperCase()}`, async () =>
        ctx.request({ method: "POST", path: `/product/${product.name}/`, body: await readJsonFile(options.file) })
      );
      ctx.output(result, ctx.program.opts());
    });

  for (const [name, path] of Object.entries(product.lifecycle)) {
    cmd
      .command(name)
      .description(`${name} ${product.name.toUpperCase()} product`)
      .argument("<id>", "product ID")
      .option("-y, --yes", "skip confirmation")
      .action(async (id, options) => {
        await ctx.confirm({
          confirmed: options.yes,
          expected: name,
          message: `Type ${name} to ${name} ${product.name.toUpperCase()} ${id}`,
          automationHint: `Missing confirmation. Re-run with --yes to ${name} in automation.`
        });
        const result = await ctx.withSpinner(`${name} ${product.name.toUpperCase()}`, () =>
          ctx.request({ method: "POST", path: `/product/${product.name}/${id}/${path}` })
        );
        ctx.output(result, ctx.program.opts());
      });
  }

  cmd
    .command("renew")
    .description(`Renew ${product.name.toUpperCase()} product from a JSON request body`)
    .argument("<id>", "product ID")
    .requiredOption("--file <path>", "JSON request body")
    .option("-y, --yes", "skip confirmation")
    .action(async (id, options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "renew",
        message: `Type renew to renew ${product.name.toUpperCase()} ${id}`,
        automationHint: `Missing confirmation. Re-run with --yes to renew ${product.name.toUpperCase()} in automation.`
      });
      const result = await ctx.withSpinner(`Renewing ${product.name.toUpperCase()}`, async () =>
        ctx.request({ method: "POST", path: `/product/${product.name}/${id}/renew`, body: await readJsonFile(options.file) })
      );
      ctx.output(result, ctx.program.opts());
    });

  if (product.firewall) {
    registerFirewallCommands(cmd.command("firewall").description(`Manage ${product.name.toUpperCase()} firewall rules`), ctx, product.name);
  }
}

function registerRosCommands(program: Command, ctx: CliContext) {
  const ros = program.command("ros").description("Manage RainYun object storage");
  const instances = ros.command("instances").description("Manage ROS instances");

  instances.command("list").option("--options <query>").description("List ROS instances").action(async (options) => {
    const result = await ctx.withSpinner("Fetching ROS instances", () =>
      ctx.request({ method: "GET", path: "/product/ros/instance/", query: { options: standardQueryOptions(options.options) } })
    );
    ctx.output(result, ctx.program.opts());
  });
  instances.command("detail").argument("<id>").description("Show ROS instance details").action(async (id) => {
    const result = await ctx.withSpinner("Fetching ROS instance details", () =>
      ctx.request({ method: "GET", path: `/product/ros/instance/${id}` })
    );
    ctx.output(result, ctx.program.opts());
  });
  instances
    .command("create")
    .description("Create a ROS instance")
    .requiredOption("--plan-id <id>", "plan ID")
    .requiredOption("--duration <months>", "duration in months")
    .option("--coupon-id <id>", "coupon ID", "0")
    .option("-y, --yes", "skip confirmation")
    .action(async (options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: "create",
        message: "Type create to create a billable ROS instance",
        automationHint: "Missing confirmation. Re-run with --yes to create the ROS instance in automation."
      });
      const result = await ctx.withSpinner("Creating ROS instance", () =>
        ctx.request({
          method: "POST",
          path: "/product/ros/instance",
          body: {
            plan_id: parsePositiveInteger("plan-id", options.planId),
            duration: parsePositiveInteger("duration", options.duration),
            with_coupon_id: parseNonNegativeInteger("coupon-id", options.couponId)
          }
        })
      );
      ctx.output(result, ctx.program.opts());
    });

  const buckets = ros.command("buckets").description("Manage ROS buckets");
  buckets.command("list").option("--options <query>").description("List ROS buckets").action(async (options) => {
    const result = await ctx.withSpinner("Fetching ROS buckets", () =>
      ctx.request({ method: "GET", path: "/product/ros/bucket/", query: { options: standardQueryOptions(options.options) } })
    );
    ctx.output(result, ctx.program.opts());
  });
  buckets.command("detail").argument("<id>").description("Show ROS bucket details").action(async (id) => {
    const result = await ctx.withSpinner("Fetching ROS bucket details", () =>
      ctx.request({ method: "GET", path: `/product/ros/bucket/${id}` })
    );
    ctx.output(result, ctx.program.opts());
  });
  buckets.command("create").argument("<name>").requiredOption("--instance <id>").description("Create ROS bucket").action(async (name, options) => {
    const result = await ctx.withSpinner("Creating ROS bucket", () =>
      ctx.request({
        method: "POST",
        path: "/product/ros/bucket",
        body: { bucket_name: name, instance_id: parsePositiveInteger("instance", options.instance) }
      })
    );
    ctx.output(result, ctx.program.opts());
  });
  buckets.command("delete").argument("<id>").option("-y, --yes").description("Delete ROS bucket").action(async (id, options) => {
    await ctx.confirm({
      confirmed: options.yes,
      expected: "delete",
      message: `Type delete to delete ROS bucket ${id}`,
      automationHint: "Missing confirmation. Re-run with --yes to delete the ROS bucket in automation."
    });
    const result = await ctx.withSpinner("Deleting ROS bucket", () =>
      ctx.request({ method: "DELETE", path: `/product/ros/bucket/${id}` })
    );
    ctx.output(result, ctx.program.opts());
  });
  buckets.command("public").argument("<id>").requiredOption("--enabled <true|false>").description("Toggle ROS bucket public access").action(async (id, options) => {
    parseBoolean("enabled", options.enabled);
    const result = await ctx.withSpinner("Toggling ROS bucket public access", () =>
      ctx.request({ method: "POST", path: `/product/ros/bucket/${id}/toggle-public-access` })
    );
    ctx.output(result, ctx.program.opts());
  });
  buckets.command("keys").argument("<id>").description("Regenerate ROS bucket keys").option("-y, --yes").action(async (id, options) => {
    await ctx.confirm({
      confirmed: options.yes,
      expected: "rotate",
      message: `Type rotate to regenerate keys for ROS bucket ${id}`,
      automationHint: "Missing confirmation. Re-run with --yes to rotate ROS bucket keys in automation."
    });
    const result = await ctx.withSpinner("Regenerating ROS bucket keys", () =>
      ctx.request({ method: "POST", path: `/product/ros/bucket/${id}/regenerate-keys` })
    );
    ctx.output(result, ctx.program.opts());
  });
}

function registerCdnCommands(program: Command, ctx: CliContext) {
  const cdn = program.command("cdn").description("Manage RainYun CDN");
  cdn.command("list").option("--options <query>").description("List CDN sites").action(async (options) => {
    const result = await ctx.withSpinner("Fetching CDN sites", () =>
      ctx.request({ method: "GET", path: "/product/rcdn/", query: { options: standardQueryOptions(options.options) } })
    );
    ctx.output(result, ctx.program.opts());
  });
  cdn.command("detail").argument("<id>").description("Show CDN site details").action(async (id) => {
    const result = await ctx.withSpinner("Fetching CDN site details", () =>
      ctx.request({ method: "GET", path: `/product/rcdn/${id}` })
    );
    ctx.output(result, ctx.program.opts());
  });
  for (const [name, method, suffix] of [
    ["create", "POST", ""],
    ["origin", "PATCH", "/origin"],
    ["purge", "POST", "/purge"],
    ["waf", "PATCH", "/waf"]
  ] as const) {
    cdn.command(name).argument("[id]").requiredOption("--file <path>", "JSON request body").option("-y, --yes").description(`${name} CDN using JSON body`).action(async (id, options) => {
      await ctx.confirm({
        confirmed: options.yes,
        expected: name,
        message: `Type ${name} to ${name} CDN configuration`,
        automationHint: `Missing confirmation. Re-run with --yes to ${name} CDN in automation.`
      });
      const path = name === "create" ? "/product/rcdn/" : `/product/rcdn/${id}${suffix}`;
      const result = await ctx.withSpinner(`${name} CDN`, async () =>
        ctx.request({ method, path, body: await readJsonFile(options.file) })
      );
      ctx.output(result, ctx.program.opts());
    });
  }
}

function registerDomainCommands(program: Command, ctx: CliContext) {
  const domain = program.command("domain").description("Manage RainYun domains and DNS");
  domain.command("list").option("--options <query>").description("List verified domains").action(async (options) => {
    const result = await ctx.withSpinner("Fetching domains", () =>
      ctx.request({ method: "GET", path: "/product/domain/certify", query: { options: standardQueryOptions(options.options) } })
    );
    ctx.output(result, ctx.program.opts());
  });
  domain.command("detail").argument("<domain>").description("Show domain WHOIS info").action(async (domainName) => {
    const result = await ctx.withSpinner("Fetching domain WHOIS", () =>
      ctx.request({ method: "GET", path: "/product/domain/whois", query: { domain: domainName } })
    );
    ctx.output(result, ctx.program.opts());
  });

  const dns = domain.command("dns").description("Manage domain DNS records");
  dns.command("list").argument("<id>").description("List DNS records").action(() =>
    unsupported("DNS record listing", "rainyun raw GET /product/domain/<id>/dns")
  );
  dns.command("add").argument("<id>").requiredOption("--host <host>").requiredOption("--type <type>").requiredOption("--value <value>").option("--ttl <seconds>", "TTL", "600").description("Add DNS record").action(async (id, options) => {
    const result = await ctx.withSpinner("Adding DNS record", () =>
      ctx.request({
        method: "POST",
        path: `/product/domain/${id}/dns`,
        body: {
          name: options.host,
          type: options.type,
          value: options.value,
          ttl: parsePositiveInteger("ttl", options.ttl)
        }
      })
    );
    ctx.output(result, ctx.program.opts());
  });
  dns.command("set").argument("<id>").argument("<record-id>").requiredOption("--file <path>", "JSON request body").description("Update DNS record").action(async (id, recordId, options) => {
    const body = { ...(await readJsonFile(options.file)), record_id: parsePositiveInteger("record-id", recordId) };
    const result = await ctx.withSpinner("Updating DNS record", () =>
      ctx.request({ method: "PATCH", path: `/product/domain/${id}/dns`, body })
    );
    ctx.output(result, ctx.program.opts());
  });
  dns.command("delete").argument("<id>").argument("<record-id>").option("-y, --yes").description("Delete DNS record").action(async (id, recordId, options) => {
    await ctx.confirm({
      confirmed: options.yes,
      expected: "delete",
      message: `Type delete to delete DNS record ${recordId}`,
      automationHint: "Missing confirmation. Re-run with --yes to delete the DNS record in automation."
    });
    const result = await ctx.withSpinner("Deleting DNS record", () =>
      ctx.request({
        method: "DELETE",
        path: `/product/domain/${id}/dns`,
        body: { record_id: parsePositiveInteger("record-id", recordId) }
      })
    );
    ctx.output(result, ctx.program.opts());
  });
}

function registerSslCommands(program: Command, ctx: CliContext) {
  const ssl = program.command("ssl").description("Manage RainYun SSL certificates");
  ssl.command("list").option("--options <query>").description("List SSL certificates").action(async (options) => {
    const result = await ctx.withSpinner("Fetching SSL certificates", () =>
      ctx.request({ method: "GET", path: "/product/sslcenter/", query: { options: standardQueryOptions(options.options) } })
    );
    ctx.output(result, ctx.program.opts());
  });
  ssl.command("detail").argument("<id>").description("Show SSL certificate details").action(async (id) => {
    const result = await ctx.withSpinner("Fetching SSL certificate details", () =>
      ctx.request({ method: "GET", path: `/product/sslcenter/${id}` })
    );
    ctx.output(result, ctx.program.opts());
  });
  ssl.command("upload").requiredOption("--cert <path>").requiredOption("--key <path>").description("Upload SSL certificate").action(async (options) => {
    const result = await ctx.withSpinner("Uploading SSL certificate", async () =>
      ctx.request({
        method: "POST",
        path: "/product/sslcenter/",
        body: { cert: await readTextFile(options.cert), key: await readTextFile(options.key) }
      })
    );
    ctx.output(result, ctx.program.opts());
  });
  ssl.command("replace").argument("<id>").requiredOption("--cert <path>").requiredOption("--key <path>").option("-y, --yes").description("Replace SSL certificate").action(async (id, options) => {
    await ctx.confirm({
      confirmed: options.yes,
      expected: "replace",
      message: `Type replace to replace SSL certificate ${id}`,
      automationHint: "Missing confirmation. Re-run with --yes to replace the SSL certificate in automation."
    });
    const result = await ctx.withSpinner("Replacing SSL certificate", async () =>
      ctx.request({
        method: "PUT",
        path: `/product/sslcenter/${id}`,
        body: { cert: await readTextFile(options.cert), key: await readTextFile(options.key) }
      })
    );
    ctx.output(result, ctx.program.opts());
  });
  ssl.command("delete").argument("<id>").option("-y, --yes").description("Delete SSL certificate").action(async (id, options) => {
    await ctx.confirm({
      confirmed: options.yes,
      expected: "delete",
      message: `Type delete to delete SSL certificate ${id}`,
      automationHint: "Missing confirmation. Re-run with --yes to delete the SSL certificate in automation."
    });
    const result = await ctx.withSpinner("Deleting SSL certificate", () =>
      ctx.request({ method: "DELETE", path: `/product/sslcenter/${id}` })
    );
    ctx.output(result, ctx.program.opts());
  });
}
