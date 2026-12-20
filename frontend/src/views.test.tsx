import { expect, test } from "vitest";
import { groupControls, type Assessment, type Stage } from "./assessment";
import { renderToStaticMarkup } from "react-dom/server";
import { RiskGauge } from "./RiskGauge";

test("controls remain visible in the right group, even with missing evidence", () => {
  const stages: Stage[] = ["Implemented", "Partial", "Absent", "Unknown"];
  const result = {
    stages,
    rows: [{ name: "MFA", key: "mfa", answer: "Unknown", value: 75 }],
  } as Assessment;
  expect(groupControls(result).Unknown[0].name).toBe("MFA");
  expect(groupControls(result).Partial).toHaveLength(0);
});
test("gauge uses configured ceilings", () => {
  const html = renderToStaticMarkup(
    <RiskGauge
      score={30}
      ceilings={{
        "Very low": 15,
        Low: 37,
        Moderate: 61,
        High: 80,
        Critical: 100,
      }}
    />,
  );
  expect(html).toContain("Low risk, 16–37");
  expect(html).toContain("30");
});
