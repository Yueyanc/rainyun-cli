import { CliError } from "./errors.js";
import { resolveConfig } from "./config.js";

export type ApiOptions = {
  method: string;
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  requiresAuth?: boolean;
};

export async function request(options: ApiOptions) {
  const config = await resolveConfig();
  if (options.requiresAuth !== false && !config.apiKey) {
    throw new CliError(
      "Missing RainYun API key. Run 'rainyun auth login' or set RAINYUN_API_KEY.",
      2
    );
  }

  const url = new URL(options.path, config.baseUrl);
  for (const [key, value] of Object.entries(options.query || {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  const headers: Record<string, string> = {
    "content-type": "application/json"
  };
  if (options.requiresAuth !== false && config.apiKey) {
    headers["x-api-key"] = config.apiKey;
  }

  const response = await fetch(url, {
    method: options.method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });

  const text = await response.text();
  const payload = text ? parseJson(text) : null;

  if (!response.ok) {
    throw new CliError(
      `RainYun API request failed with HTTP ${response.status}. Check the API key and endpoint, then retry.`,
      response.status === 401 || response.status === 403 ? 1 : 1
    );
  }

  return payload;
}

function parseJson(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
