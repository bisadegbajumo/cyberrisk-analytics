export const bands = [
  {
    level: "Very low",
    colour: "#448160",
    meaning: "Few gaps appear in the sample controls.",
    action: "Accept if checks pass. Confirm controls at renewal.",
  },
  {
    level: "Low",
    colour: "#99b58a",
    meaning: "Some gaps remain, but their combined score is limited.",
    action: "Accept if checks pass. Agree a date to address outstanding gaps.",
  },
  {
    level: "Moderate",
    colour: "#e1b554",
    meaning: "Control gaps or previous incidents warrant closer review.",
    action:
      "Refer to an underwriter. Request evidence for the largest risk drivers.",
  },
  {
    level: "High",
    colour: "#d88955",
    meaning: "Substantial gaps could hinder prevention or recovery.",
    action:
      "Refer for senior review. Request a remediation plan and evidence of recovery tests.",
  },
  {
    level: "Critical",
    colour: "#b95543",
    meaning:
      "The combined gaps and incident history approach the maximum score.",
    action:
      "Decline under the demo rules. Reassess after verifying improvements.",
  },
].map((band, i) => ({
  ...band,
  range: (i === 0 ? 0 : i * 20 + 1) + "–" + (i + 1) * 20,
}));
export function bandFor(score: number) {
  return bands[Math.max(0, Math.ceil(score / 20) - 1)];
}
