export const BYOK_STORAGE_KEY = "byok";

export const PROVIDERS = {
  anthropic: {
    label: "Anthropic",
    keyLabel: "Anthropic API key",
    models: ["claude-haiku-4-5", "claude-sonnet-4-6", "claude-opus-4-7"],
  },
  openai: {
    label: "OpenAI",
    keyLabel: "OpenAI API key",
    models: ["gpt-4o-mini", "gpt-4o", "o1-mini"],
  },
  google: {
    label: "Google",
    keyLabel: "Google API key",
    models: ["gemini-2.0-flash", "gemini-2.5-pro"],
  },
} as const;

export type ProviderId = keyof typeof PROVIDERS;

export interface ByokConfig {
  provider: string; // ProviderId or the test sentinel "mock"
  apiKey: string;
  model: string;
}

export function loadByok(): ByokConfig | null {
  try {
    const raw = localStorage.getItem(BYOK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ByokConfig>;
    if (!parsed.provider || !parsed.apiKey || !parsed.model) return null;
    return {
      provider: parsed.provider,
      apiKey: parsed.apiKey,
      model: parsed.model,
    };
  } catch {
    return null;
  }
}

export function saveByok(config: ByokConfig) {
  localStorage.setItem(BYOK_STORAGE_KEY, JSON.stringify(config));
}

export function clearByok() {
  localStorage.removeItem(BYOK_STORAGE_KEY);
}
