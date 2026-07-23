"use client";

import { useEffect, useState } from "react";
import { Card, CardLabel, GhostButton, PrimaryButton } from "@/components/ui";
import {
  clearByok,
  loadByok,
  PROVIDERS,
  saveByok,
  type ProviderId,
} from "@/lib/byok";

export default function SettingsPage() {
  const [provider, setProvider] = useState<ProviderId>("anthropic");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState<string>(PROVIDERS.anthropic.models[0]);
  const [notice, setNotice] = useState<"saved" | "cleared" | null>(null);

  useEffect(() => {
    const existing = loadByok();
    if (existing && existing.provider in PROVIDERS) {
      const p = existing.provider as ProviderId;
      setProvider(p);
      setApiKey(existing.apiKey);
      setModel(
        (PROVIDERS[p].models as readonly string[]).includes(existing.model)
          ? existing.model
          : PROVIDERS[p].models[0],
      );
    }
  }, []);

  function handleProviderChange(next: ProviderId) {
    setProvider(next);
    setModel(PROVIDERS[next].models[0]);
    setNotice(null);
  }

  function handleSave() {
    saveByok({ provider, apiKey: apiKey.trim(), model });
    setNotice("saved");
  }

  function handleClear() {
    clearByok();
    setApiKey("");
    setProvider("anthropic");
    setModel(PROVIDERS.anthropic.models[0]);
    setNotice("cleared");
  }

  const selectClasses =
    "w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100";

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Coach settings</h1>
        <p className="mt-1 text-stone-600">
          Bring your own key. It stays in this browser&apos;s localStorage and
          is sent only with your own coach requests — this demo never bills
          anyone but you.
        </p>
      </div>

      <Card>
        <div className="space-y-5">
          <div>
            <CardLabel>Provider</CardLabel>
            <select
              data-testid="provider-select"
              value={provider}
              onChange={(e) =>
                handleProviderChange(e.target.value as ProviderId)
              }
              className={selectClasses}
            >
              {(Object.keys(PROVIDERS) as ProviderId[]).map((id) => (
                <option key={id} value={id}>
                  {PROVIDERS[id].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              data-testid="apikey-label"
              htmlFor="apikey"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-500"
            >
              {PROVIDERS[provider].keyLabel}
            </label>
            <input
              id="apikey"
              data-testid="apikey-input"
              type="password"
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                setNotice(null);
              }}
              placeholder="Paste your key — it never leaves your browser except to call your provider"
              className={selectClasses}
            />
          </div>

          <div>
            <CardLabel>Model</CardLabel>
            <select
              data-testid="model-select"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className={selectClasses}
            >
              {PROVIDERS[provider].models.map((m, i) => (
                <option key={m} value={m}>
                  {m}
                  {i === 0 ? " (default)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 border-t border-stone-100 pt-4">
            <PrimaryButton
              testid="byok-save-btn"
              onClick={handleSave}
              disabled={!apiKey.trim()}
            >
              Save
            </PrimaryButton>
            <GhostButton testid="byok-clear-btn" onClick={handleClear}>
              Clear
            </GhostButton>
            {notice === "saved" && (
              <span
                data-testid="settings-saved"
                className="text-sm font-medium text-emerald-600"
              >
                Settings saved ✓
              </span>
            )}
            {notice === "cleared" && (
              <span className="text-sm font-medium text-stone-500">
                Key cleared
              </span>
            )}
          </div>
        </div>
      </Card>

      <Card className="bg-stone-50">
        <CardLabel>How this works</CardLabel>
        <ul className="list-inside list-disc space-y-1 text-sm text-stone-600">
          <li>
            Without a key, the AI Coach falls back to seeded coaching copy —
            every other feature works fully.
          </li>
          <li>
            With a key, the coach calls your chosen provider through the
            server route <code>/api/coach</code>, using your key from the
            request only. Nothing is logged or stored server-side.
          </li>
          <li>Clear wipes the key from localStorage at any time.</li>
        </ul>
      </Card>
    </div>
  );
}
