import { create } from "zustand";

interface GlossaryState {
  /** courseSlug + ":" + lessonId → term → definition. */
  cache: Map<string, Map<string, string>>;
  load: (slug: string, lessonId: string) => Promise<Map<string, string>>;
  lookup: (slug: string, lessonId: string, term: string) => string | undefined;
}

export const useGlossary = create<GlossaryState>((set, get) => ({
  cache: new Map(),
  async load(slug, lessonId) {
    const key = `${slug}:${lessonId}`;
    const existing = get().cache.get(key);
    if (existing) return existing;
    const map = new Map<string, string>();
    try {
      const raw = await window.api.courses.readFile(
        slug,
        `lessons/${lessonId}/glossary.json`
      );
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          for (const [k, v] of Object.entries(parsed)) {
            if (typeof v === "string") map.set(k.toLowerCase(), v);
          }
        }
      }
    } catch {
      // missing file is normal; treat as empty glossary
    }
    set((s) => {
      const next = new Map(s.cache);
      next.set(key, map);
      return { cache: next };
    });
    return map;
  },
  lookup(slug, lessonId, term) {
    const key = `${slug}:${lessonId}`;
    return get().cache.get(key)?.get(term.toLowerCase());
  },
}));
