import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { z } from "zod";

const ConfigSchema = z.object({
  apiKey: z.string().min(1).optional(),
  baseUrl: z.string().url().optional()
});

export type Config = z.infer<typeof ConfigSchema>;

export function configPath() {
  const root = process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
  return join(root, "rainyun-cli", "config.json");
}

export async function loadConfig(): Promise<Config> {
  try {
    const raw = await readFile(configPath(), "utf8");
    return ConfigSchema.parse(JSON.parse(raw));
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

export async function saveConfig(config: Config) {
  const target = configPath();
  await mkdir(dirname(target), { recursive: true, mode: 0o700 });
  const tmp = `${target}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
  await rename(tmp, target);
}

export async function clearConfig() {
  await saveConfig({});
}

export async function resolveConfig() {
  const config = await loadConfig();
  return {
    apiKey: process.env.RAINYUN_API_KEY || config.apiKey,
    baseUrl: process.env.RAINYUN_BASE_URL || config.baseUrl || "https://api.v2.rainyun.com",
    source: process.env.RAINYUN_API_KEY ? "env" : config.apiKey ? "config" : "none"
  };
}
