import { loadSdk, getApiKey } from "./client";
import type { ModelInfo } from "../ipc/channels";

const STATIC_FALLBACK: ModelInfo[] = [
  { id: "auto", label: "Auto", group: "everyday" },
  { id: "composer-2.5", label: "Composer 2.5", group: "everyday" },
  { id: "composer-2.5-thinking-high", label: "Composer 2.5 + thinking:high", group: "everyday" },
  { id: "claude-4.6-sonnet", label: "Claude 4.6 Sonnet", group: "premium", costDots: 2 },
  { id: "claude-opus-4-7-thinking-medium", label: "Claude Opus 4.7 (thinking)", group: "premium", costDots: 4 },
  { id: "gpt-5.5-medium", label: "GPT-5.5", group: "premium", costDots: 2 },
  { id: "gpt-5.3-codex", label: "GPT-5.3 Codex", group: "premium", costDots: 3 },
  { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro", group: "premium", costDots: 2 },
  { id: "grok-4", label: "Grok 4", group: "premium", costDots: 2 },
];

let cache: ModelInfo[] | null = null;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("models.list timed out")), ms)
    ),
  ]);
}

export async function listModels(force = false): Promise<ModelInfo[]> {
  if (cache && !force) return cache;
  const sdk = await loadSdk();
  const key = await getApiKey();
  if (sdk && key) {
    try {
      const Cursor = sdk.Cursor ?? sdk.default?.Cursor ?? sdk.default;
      if (Cursor?.models?.list) {
        const remote = await withTimeout<any[]>(Cursor.models.list({ apiKey: key }), 10000);
        const mapped: ModelInfo[] = (remote || []).map((m: any) => ({
          id: m.id,
          label: m.label ?? m.id,
          group: looksPremium(m.id) ? "premium" : "everyday",
          costDots: costDotsFor(m.id),
        }));
        if (mapped.length > 0) {
          cache = mergeWithFallback(mapped);
          return cache;
        }
      }
    } catch {
      // fall through to static
    }
  }
  cache = STATIC_FALLBACK;
  return cache;
}

function mergeWithFallback(remote: ModelInfo[]): ModelInfo[] {
  const ids = new Set(remote.map((m) => m.id));
  const extras = STATIC_FALLBACK.filter((m) => !ids.has(m.id));
  return [...remote, ...extras];
}

function looksPremium(id: string): boolean {
  return /claude|gpt|gemini|grok/i.test(id);
}

function costDotsFor(id: string): 1 | 2 | 3 | 4 | undefined {
  if (/opus|sonnet-thinking|gpt-5\.3-codex/i.test(id)) return 4;
  if (/sonnet|gpt-5\.5|gemini|grok/i.test(id)) return 2;
  if (/composer/i.test(id)) return undefined;
  return undefined;
}
