import { withImprovements } from "./ControlScenario";
import { expect, test } from "vitest";
import { displayBands } from "./bands";
import { initialAnswers } from "./assessment";

test("only the original sample starts with example answers", () => {
  expect(initialAnswers("CR-2026-0142").mfa).toBe("Partial");
  expect(
    Object.values(initialAnswers("OTHER")).every((s) => s === "Unknown"),
  ).toBe(true);
});
test("range labels follow the server thresholds", () => {
  const bands = displayBands({
    "Very low": 15,
    Low: 37,
    Moderate: 61,
    High: 80,
    Critical: 100,
  });
  expect(bands.map((b) => b.range)).toEqual([
    "0–15",
    "16–37",
    "38–61",
    "62–80",
    "81–100",
  ]);
});

test("a preview can combine changes without mutating draft or incident closure", () => {
  const draft = Object.freeze({
    ...initialAnswers("CR-2026-0142"),
    unresolved: "Yes" as const,
  });
  const preview = withImprovements(draft, ["mfa", "backups", "third_party"]);
  expect(preview).toEqual({
    ...draft,
    mfa: "Implemented",
    backups: "Implemented",
    third_party: "Implemented",
  });
  expect(draft.mfa).toBe("Partial");
  expect(draft.backups).toBe("Absent");
  expect(draft.third_party).toBe("Unknown");
  expect(withImprovements(draft, [])).toEqual(draft);
});
