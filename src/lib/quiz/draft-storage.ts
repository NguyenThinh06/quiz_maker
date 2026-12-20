const DEFAULT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

interface StoredDraft {
  answers: Record<string, string>;
  savedAt: number;
}

export function saveQuizDraft(
  key: string,
  answers: Record<string, string>,
): void {
  if (typeof window === "undefined") return;
  try {
    const entries = Object.entries(answers).filter(
      ([, v]) => typeof v === "string" && v.trim().length > 0,
    );
    if (entries.length === 0) {
      window.localStorage.removeItem(key);
      return;
    }
    const payload: StoredDraft = {
      answers: Object.fromEntries(entries),
      savedAt: Date.now(),
    };
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadQuizDraft(
  key: string,
  maxAgeMs: number = DEFAULT_MAX_AGE_MS,
): Record<string, string> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.savedAt !== "number" ||
      !parsed.answers ||
      typeof parsed.answers !== "object" ||
      Array.isArray(parsed.answers)
    ) {
      window.localStorage.removeItem(key);
      return null;
    }
    if (Date.now() - parsed.savedAt > maxAgeMs) {
      window.localStorage.removeItem(key);
      return null;
    }
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed.answers)) {
      if (typeof v === "string" && v.trim().length > 0) {
        clean[k] = v;
      }
    }
    return Object.keys(clean).length > 0 ? clean : null;
  } catch {
    return null;
  }
}

export function clearQuizDraft(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}
