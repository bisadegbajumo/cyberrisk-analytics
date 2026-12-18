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
  const output = execFileSync(
    ".venv/bin/python",
    ["-m", "tests.profile_roundtrip"],
    {
      cwd: "../backend",
      input: JSON.stringify(payload),
      encoding: "utf8",
    },
  );
  const saved = JSON.parse(output);
  expect(saved.exposure).toEqual(payload.exposure);
  const report = renderToStaticMarkup(<ExposureSummary profile={saved} />);
  expect(report).toContain("£1,500,000");
  expect(report).toContain("0.25 h");
  expect(report).toContain("UK South");
  expect(report).toContain("exceeds the maximum");
  expect(report).toContain("no alternative");
  expect(report).toContain("£0");
});
