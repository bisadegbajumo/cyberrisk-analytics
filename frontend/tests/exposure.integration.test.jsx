import { Trend, Comparison } from "../src/AssessmentHistory";
import { Dashboard } from "../src/Dashboard";
import { SecurityControls } from "../src/SecurityControls";
import { ReportPreview } from "../src/ReportPreview";
import { initialAnswers } from "../src/assessment";
import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ExposureSummary } from "../src/ExposureSummary";
import { newService } from "../src/exposure";
import { fromForm } from "../src/profiles";
import React from "react";
import { execFileSync } from "node:child_process";

test("profile form payload survives FastAPI, SQLite and report rendering", () => {
  const form = new FormData();
  for (const [name, value] of Object.entries({
    name: "Synthetic Trading",
    industry: "Retail",
    country: "Ireland",
    employees: "24",
    revenue: "3000000",
    rto_hours: "8",
    rpo_hours: "0.25",
    downtime_hours: "4",
    dependent_revenue_pct: "70",
    daily_extra_cost: "0",
    requested_limit: "1500000",
  }))
    form.set(name, value);
  const cloud = newService("Cloud", "Example Cloud");
  cloud.primary = true;
  cloud.region = "UK South";
  cloud.criticality = "Critical";
  cloud.alternative = "No";
  const payload = fromForm(form, [cloud, newService("Identity", "Test ID")]);
  const answers = initialAnswers("CR-2026-0142");
  const output = execFileSync(
    ".venv/bin/python",
    ["-m", "tests.profile_roundtrip"],
    {
      cwd: "../backend",
      input: JSON.stringify({
        profile: payload,
        answers,
        evidence: { pam: "Review record 42" },
      }),
      encoding: "utf8",
    },
  );
  const {
    profile: saved,
    assessment: result,
    evidence,
    history,
    snapshots,
  } = JSON.parse(output);
  const [after, before] = snapshots;
  expect(before.result).toEqual(result);
  const trend = renderToStaticMarkup(
    <Trend records={history} selected={after.id} choose={() => {}} />,
  );
  expect(trend.indexOf(before.result.score + " out of 100")).toBeLessThan(
    trend.indexOf(after.result.score + " out of 100"),
  );
  const comparison = renderToStaticMarkup(
    <Comparison before={before} after={after} />,
  );
  expect(comparison).toContain("-6 pts");
  expect(comparison).toContain("Partial → Implemented");
  expect(comparison).toContain("-30 pts");
  const revised = { ...after, result: { ...after.result, version: "new" } };
  expect(
    renderToStaticMarkup(<Comparison before={before} after={revised} />),
  ).toContain("Different scoring versions");
  const views = [
    <Dashboard
      profile={saved}
      answers={answers}
      result={result}
      review={() => {}}
      editProfile={() => {}}
    />,
    <SecurityControls
      result={result}
      evidence={evidence}
      answers={answers}
      incidents={saved.incidents}
      onChange={() => {}}
    />,
    <ReportPreview
      evidence={evidence}
      profile={saved}
      result={result}
      description="Synthetic"
    />,
  ];
  for (const view of views) {
    const text = renderToStaticMarkup(view).replace(/<[^>]+>/g, "");
    expect(text).toContain(result.level);
    expect(text.replaceAll(" ", "")).toContain(result.score + "/100");
  }
  expect(result.rows).toHaveLength(12);
  const controls = renderToStaticMarkup(views[1]);
  expect(controls).toContain("10 of 12 known");
  for (const row of result.rows) {
    expect(controls).toContain(row.name);
    expect(controls).toContain(row.evidence);
  }
  expect(controls).toContain("Review record 42");
  expect(renderToStaticMarkup(views[2])).toContain("Review record 42");
  const dashboard = renderToStaticMarkup(views[0]);
  expect(dashboard).toContain("Top risk drivers");
  expect(dashboard).toContain("What if controls improve?");
  expect(dashboard).toContain(result.inherent - result.score + " pts");
  expect(dashboard).toContain(
    "Missing information (" + result.missing.length + ")",
  );
  expect(dashboard).toContain("Actions (" + result.actions.length + ")");
  for (const category of result.factors) {
    expect(dashboard).toContain(category.name);
    expect(dashboard).toContain(
      "Weight in frequency " + category.frequency_weight + "%",
    );
  }
  expect(dashboard).toContain("Business resilience");
  expect(dashboard).toContain("Identity and access");
  expect(dashboard).toContain("Recovery target exceeds downtime tolerance.");
  expect(result.decision).toBe("Refer");

  expect(saved.exposure).toEqual(payload.exposure);
  const report = renderToStaticMarkup(<ExposureSummary profile={saved} />);
  expect(report).toContain("£1,500,000");
  expect(report).toContain("0.25 h");
  expect(report).toContain("UK South");
  expect(report).toContain("exceeds the maximum");
  expect(report).toContain("no alternative");
  expect(report).toContain("£0");
});
