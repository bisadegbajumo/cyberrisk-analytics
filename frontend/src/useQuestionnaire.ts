import { useEffect, useState } from "react";
import { initialAnswers, type Answers, type ControlKey } from "./assessment";

export type Evidence = Partial<Record<ControlKey, string>>;
type Draft = { answers: Answers; evidence: Evidence };
type Entry = {
  draft: Draft;
  status: "new" | "saved" | "edited" | "saving" | "failed";
};

export function useQuestionnaire(reference: string) {
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const entry = entries[reference];
  const url =
    "/api/businesses/" + encodeURIComponent(reference) + "/questionnaire";

  useEffect(() => {
    if (!reference || entry) return;
    const controller = new AbortController();
    setLoadError("");
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw Error();
        const saved: Draft | null = await response.json();
        if (!controller.signal.aborted) {
          setEntries((previous) => ({
            ...previous,
            [reference]: {
              draft: saved ?? {
                answers: initialAnswers(reference),
                evidence: {},
              },
              status: saved ? "saved" : "new",
            },
          }));
        }
      } catch {
        if (!controller.signal.aborted) setLoadError(reference);
      }
    }
    load();
    return () => controller.abort();
  }, [reference, entry, url, attempt]);

  const unsaved = Object.values(entries).some((e) =>
    ["edited", "saving", "failed"].includes(e.status),
  );
  useEffect(() => {
    if (!unsaved) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  function update(draft: Draft, status: Entry["status"]) {
    setEntries((previous) => ({ ...previous, [reference]: { draft, status } }));
  }
  async function save() {
    const { draft } = entry;
    update(draft, "saving");
    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (!response.ok) throw Error();
      update(draft, "saved");
    } catch {
      update(draft, "failed");
    }
  }
  return {
    draft: entry?.draft,
    status: entry?.status,
    failed: loadError === reference,
    retry: () => setAttempt((n) => n + 1),
    edit: (changes: Partial<Draft>) =>
      update({ ...entry.draft, ...changes }, "edited"),
    save,
  };
}
