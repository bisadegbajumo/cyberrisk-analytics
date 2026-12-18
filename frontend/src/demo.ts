import { bandFor } from "./bands";
// Temporary interaction model for the five prototype controls. No underwriting use.
export const controls = [
  {
    name: "Multi-factor authentication",
    choices: ["All accounts", "Limited rollout", "None"],
    points: [0, 10, 15],
    action: "Extend MFA to all accounts.",
  },
  {
    name: "Immutable backups",
    choices: ["In place", "Missing"],
    points: [0, 6],
    action: "Keep an immutable backup.",
  },
  {
    name: "Recovery testing",
    choices: ["Regular", "Ad hoc", "Never"],
    points: [0, 3, 6],
    action: "Schedule regular restoration tests.",
  },
  {
    name: "Security training",
    choices: ["Regular", "Ad hoc", "Never"],
    points: [0, 3, 6],
    action: "Schedule regular security training.",
  },
  {
    name: "Endpoint protection",
    choices: ["Full coverage", "Partial", "None"],
    points: [0, 6, 12],
    action: "Extend protection to all devices.",
  },
];
// Each answer is an index into the corresponding control’s choices and points.
export const defaults = [1, 1, 1, 1, 0];

const incidentCap = 2;
const pointsPerIncident = 5;
const maximumPoints =
  controls.reduce((sum, control) => sum + Math.max(...control.points), 0) +
  incidentCap * pointsPerIncident;

export type Preview = ReturnType<typeof preview>;

export function preview(answers: number[], incidents: number) {
  const rows = controls.map((control, i) => ({
    ...control,
    maximum: Math.max(...control.points),
    answer: control.choices[answers[i]],
    value: control.points[answers[i]],
  }));
  const gaps = rows
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);
  const factors = [
    ...rows,
    {
      name: "Previous incidents",
      maximum: incidentCap * pointsPerIncident,
      value: Math.min(incidents, incidentCap) * pointsPerIncident,
    },
  ].sort((a, b) => b.value - a.value);
  const score = Math.round(
    (100 * factors.reduce((sum, r) => sum + r.value, 0)) / maximumPoints,
  );
  const { level } = bandFor(score);
  const missingMfa = answers[0] === 2;
  let decision = "Accept";
  if (score > 80) decision = "Decline";
  else if (score > 40 || missingMfa) decision = "Refer";

  const groups = {
    Implemented: rows.filter((row) => row.value === 0),
    Partial: gaps.filter((row) => row.value < row.maximum),
    Absent: gaps.filter((row) => row.value === row.maximum),
  };
  const complete = groups.Implemented.length;
  const maturity = {
    Implemented: complete,
    Partial: groups.Partial.length,
    Absent: groups.Absent.length,
  };
  return {
    groups,
    rows,
    gaps,
    factors,
    score,
    level,
    decision,
    complete,
    maturity,
    missingMfa,
  };
}
