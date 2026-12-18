import { bandFor } from "./bands";
import { expect, test } from "vitest";
import { defaults, preview } from "./demo";
test("full MFA reduces the demo score and closes a gap", () => {
  const initial = preview(defaults, 1);
  const improved = preview([0, ...defaults.slice(1)], 1);
  expect(improved.score).toBeLessThan(initial.score);
  expect(improved.complete).toBe(initial.complete + 1);
});
test("the supported extremes give zero and one hundred", () => {
  expect(preview([0, 0, 0, 0, 0], 0).score).toBe(0);
  expect(preview([2, 1, 2, 2, 2], 2).score).toBe(100);
});
test("band labels match the guide at every boundary", () => {
  expect(
    [0, 20, 21, 40, 41, 60, 61, 80, 81, 100].map((n) => bandFor(n).level),
  ).toEqual([
    "Very low",
    "Very low",
    "Low",
    "Low",
    "Moderate",
    "Moderate",
    "High",
    "High",
    "Critical",
    "Critical",
  ]);
});
test("large incident counts keep the preview within scale", () => {
  expect(preview([2, 1, 2, 2, 2], 500).score).toBe(100);
});

test("the Northbridge sample matches the dashboard", () => {
  const result = preview(defaults, 1);
  expect(result).toMatchObject({
    score: 49,
    level: "Moderate",
    decision: "Refer",
    maturity: { Implemented: 1, Partial: 3, Absent: 1 },
  });
  expect(preview([0, ...defaults.slice(1)], 1)).toMatchObject({
    score: 31,
    decision: "Accept",
  });
});

test("missing MFA triggers referral even with a low score", () => {
  expect(preview([2, 0, 0, 0, 0], 0)).toMatchObject({
    score: 27,
    level: "Low",
    decision: "Refer",
  });
});

test("maturity groups follow the answers, including empty stages", () => {
  const { groups } = preview(defaults, 1);
  expect(groups.Partial.map((row) => row.answer)).toEqual([
    "Limited rollout",
    "Ad hoc",
    "Ad hoc",
  ]);
  expect(groups.Absent.map((row) => row.name)).toEqual(["Immutable backups"]);
  expect(groups.Implemented.map((row) => row.name)).toEqual([
    "Endpoint protection",
  ]);
  const improved = preview([0, 0, 0, 0, 0], 1).groups;
  expect(improved.Partial).toEqual([]);
  expect(improved.Absent).toEqual([]);
  expect(improved.Implemented).toHaveLength(5);
});
