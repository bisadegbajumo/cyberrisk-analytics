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
      input: JSON.stringify({ profile: payload, answers }),
      encoding: "utf8",
    },
  );
  const { profile: saved, assessment: result } = JSON.parse(output);
  const views = [
    <Dashboard result={result} review={() => {}} />,
    <SecurityControls
      result={result}
      answers={answers}
      incidents={saved.incidents}
      onChange={() => {}}
    />,
    <ReportPreview profile={saved} result={result} description="Synthetic" />,
  ];
  for (const view of views) {
    const text = renderToStaticMarkup(view).replace(/<[^>]+>/g, "");
    expect(text).toContain(result.level);
    expect(text.replaceAll(" ", "")).toContain(result.score + "/100");
  }
  const dashboard = renderToStaticMarkup(views[0]);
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
