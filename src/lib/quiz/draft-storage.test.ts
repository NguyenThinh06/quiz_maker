import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearQuizDraft, loadQuizDraft, saveQuizDraft } from "./draft-storage";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  };
}

describe("draft-storage", () => {
  const memory = createMemoryStorage();

  beforeEach(() => {
    memory.clear();
    vi.stubGlobal("window", { localStorage: memory });
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-20T03:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("saves and restores valid answers", () => {
    saveQuizDraft("quiz-draft:1", { q1: "A", q2: '{"1":"2"}', q3: "   " });
    expect(loadQuizDraft("quiz-draft:1")).toEqual({
      q1: "A",
      q2: '{"1":"2"}',
    });
  });

  it("removes draft when saving empty answers", () => {
    saveQuizDraft("quiz-draft:1", { q1: "A" });
    saveQuizDraft("quiz-draft:1", { q1: "   " });
    expect(loadQuizDraft("quiz-draft:1")).toBeNull();
  });

  it("expires drafts older than maxAgeMs", () => {
    saveQuizDraft("quiz-draft:1", { q1: "B" });
    vi.advanceTimersByTime(25 * 60 * 60 * 1000);
    expect(loadQuizDraft("quiz-draft:1")).toBeNull();
  });

  it("clears malformed JSON safely", () => {
    memory.setItem("quiz-draft:bad", "{not-json");
    expect(loadQuizDraft("quiz-draft:bad")).toBeNull();
  });

  it("clears stored draft explicitly", () => {
    saveQuizDraft("exam-draft:abc", { q1: "C" });
    clearQuizDraft("exam-draft:abc");
    expect(loadQuizDraft("exam-draft:abc")).toBeNull();
  });
});
