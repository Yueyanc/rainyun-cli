import { readFile } from "node:fs/promises";
import { input } from "@inquirer/prompts";
import { Command } from "commander";
import ora from "ora";
import { request } from "../api.js";
import { CliError } from "../errors.js";
import { data } from "../output.js";

export type CliContext = {
  program: Command;
  request: typeof request;
  output: typeof data;
  withSpinner<T>(message: string, task: () => Promise<T>): Promise<T>;
  confirm(options: ConfirmOptions): Promise<void>;
};

export type ConfirmOptions = {
  confirmed?: boolean;
  expected: string;
  message: string;
  automationHint: string;
};

export function createCliContext(program: Command): CliContext {
  return {
    program,
    request,
    output: data,
    withSpinner: (message, task) => withSpinner(program, message, task),
    confirm
  };
}

async function withSpinner<T>(program: Command, message: string, task: () => Promise<T>): Promise<T> {
  const options = program.opts();
  if (options.json || options.quiet || !process.stderr.isTTY) return task();

  const spinner = ora(message).start();
  try {
    const result = await task();
    spinner.succeed(message);
    return result;
  } catch (error) {
    spinner.fail(message);
    throw error;
  }
}

async function confirm(options: ConfirmOptions) {
  if (options.confirmed) return;
  if (!process.stdin.isTTY) throw new CliError(options.automationHint, 2);

  const answer = await input({ message: options.message });
  if (answer !== options.expected) {
    throw new CliError("Confirmation did not match. No changes made.", 2);
  }
}

export function collectOption(value: string, previous: string[]) {
  previous.push(value);
  return previous;
}

export function standardQueryOptions(value?: string) {
  return value || JSON.stringify({ columnFilters: {}, sort: [], page: 1, perPage: 20 });
}

export function parsePositiveInteger(name: string, value: string) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new CliError(`Invalid ${name} '${value}'. Pass a positive integer.`, 2);
  }
  return parsed;
}

export function parseNonNegativeInteger(name: string, value: string) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new CliError(`Invalid ${name} '${value}'. Pass zero or a positive integer.`, 2);
  }
  return parsed;
}

export function parseBoolean(name: string, value: string) {
  if (value === "true") return true;
  if (value === "false") return false;
  throw new CliError(`Invalid ${name} '${value}'. Use true or false.`, 2);
}

export function requireChoice<const T extends readonly string[]>(
  name: string,
  value: string,
  choices: T
): T[number] {
  if (!choices.includes(value)) {
    throw new CliError(`Invalid ${name} '${value}'. Use one of: ${choices.join(", ")}.`, 2);
  }
  return value as T[number];
}

export async function readJsonFile(path: string) {
  const raw = await readFile(path, "utf8");
  try {
    return JSON.parse(raw);
  } catch {
    throw new CliError(`Invalid JSON file '${path}'. Fix the file and retry.`, 2);
  }
}

export async function readTextFile(path: string) {
  return readFile(path, "utf8");
}

export function unsupported(feature: string, rawHint?: string): never {
  const hint = rawHint ? ` Use '${rawHint}' if RainYun has enabled the endpoint for your account.` : "";
  throw new CliError(`${feature} is not available through a confirmed public API yet.${hint}`, 2);
}
