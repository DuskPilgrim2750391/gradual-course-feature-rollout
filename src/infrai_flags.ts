const BASE_URL = "https://api.infrai.cc";
const MAX_ATTEMPTS = 4;

type ApiError = { code?: string; message?: string; hint?: string } | string;

type Envelope<T> = {
  ok: boolean;
  data: T;
  error?: ApiError;
  metadata?: Record<string, unknown>;
};

export type Flag = {
  key: string;
  default_value: boolean;
  enabled: boolean;
  version: number;
};

export type Rollout = {
  key: string;
  percentage: number;
  salt: string;
  sticky_unit: "user_id";
  version: number;
};

function apiKey(): string {
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("Set INFRAI_API_KEY before running the course release.");
  return key;
}

function retryDelay(response: Response, attempt: number): number {
  const retryAfter = response.headers.get("retry-after");
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);

    const date = Date.parse(retryAfter);
    if (Number.isFinite(date)) return Math.max(0, date - Date.now());
  }
  return 250 * 2 ** attempt;
}

async function call<T>(method: "GET" | "POST", path: string, payload?: object): Promise<T> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${apiKey()}`,
        ...(payload ? { "Content-Type": "application/json" } : {}),
      },
      body: payload ? JSON.stringify(payload) : undefined,
    });

    if (response.status === 429 && attempt + 1 < MAX_ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, retryDelay(response, attempt)));
      continue;
    }

    const envelope = (await response.json()) as Envelope<T>;
    if (!envelope.ok) {
      const detail = typeof envelope.error === "string"
        ? envelope.error
        : envelope.error?.hint ?? envelope.error?.message ?? envelope.error?.code;
      throw new Error(detail ?? `Infrai request failed with HTTP ${response.status}`);
    }
    return envelope.data;
  }
  throw new Error("Infrai request attempts exhausted.");
}

const enc = encodeURIComponent;

export const infrai = {
  flags: {
    set: (payload: {
      key: string;
      description: string;
      type: "bool";
      default_value: boolean;
      enabled: boolean;
    }) => call<Flag>("POST", "/v1/flags/set", payload),
    get: (key: string) => call<Flag>("GET", `/v1/flags/get/${enc(key)}`),
    rollout: (key: string, payload: Omit<Rollout, "key">) =>
      call<Flag>("POST", `/v1/flags/rollout/${enc(key)}`, { ...payload, key }),
  },
};
