import pc from "picocolors";

export type GlobalOptions = {
  json?: boolean;
  quiet?: boolean;
  verbose?: boolean;
};

export function data(value: unknown, options: GlobalOptions = {}) {
  if (options.json) {
    process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
    return;
  }

  if (typeof value === "string") {
    process.stdout.write(`${value}\n`);
    return;
  }

  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

export function info(message: string, options: GlobalOptions = {}) {
  if (options.quiet) return;
  process.stderr.write(`${pc.cyan("info")} ${message}\n`);
}

export function success(message: string, options: GlobalOptions = {}) {
  if (options.quiet) return;
  process.stderr.write(`${pc.green("ok")} ${message}\n`);
}

export function warn(message: string, options: GlobalOptions = {}) {
  if (options.quiet) return;
  process.stderr.write(`${pc.yellow("warning")} ${message}\n`);
}

export function fatal(message: string) {
  process.stderr.write(`${pc.red("error")} ${message}\n`);
}

export function maskSecret(secret: string) {
  if (secret.length <= 8) return "********";
  return `${secret.slice(0, 4)}...${secret.slice(-4)}`;
}
