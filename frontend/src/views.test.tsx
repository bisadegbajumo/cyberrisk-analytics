import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Dashboard } from "./Dashboard";
import { ReportPreview } from "./ReportPreview";
import { SecurityControls } from "./SecurityControls";
import { defaults, preview } from "./demo";
import type { Business } from "./profiles";

const profile: Business = {
  reference: "TEST",
  synthetic: true,
  name: "Synthetic Ltd",
  country: "Ireland",
  industry: "Retail",
  employees: 50,
  revenue: 1000000,
  claims: 0,
  incidents: 1,
  incident_notes: "",
  claim_notes: "",
  sensitive_data: [],
  cloud_providers: [],
  dependencies: [],
  coverage: null,
};

test("all three assessment views display the same result", () => {
  const result = preview(defaults, profile.incidents);
  const views = [
    <Dashboard result={result} review={() => {}} />,
    <SecurityControls result={result} answers={defaults} onChange={() => {}} />,
    <ReportPreview result={result} description="Retail" profile={profile} />,
  ];
  for (const view of views) {
    const html = renderToStaticMarkup(view);
    expect(html).toContain("Moderate");
    expect(html.replace(/<[^>]+>/g, "")).toMatch(/49\s*\/\s*100/);
  }
});

test("tracks scale to factor maxima and fills show points on a common scale", () => {
  const result = preview(defaults, 1);
  const html = renderToStaticMarkup(
    <Dashboard result={result} review={() => {}} />,
  );
  const widths = Array.from(
    html.matchAll(
      /class="rail"[^>]*width:([\d.]+)%"[^>]*><div style="width:([\d.]+)%"/g,
    ),
    (match) => [Number(match[1]), Number(match[2])],
  );
  const [mfa, backups] = widths;
  expect(mfa[0]).toBe(100);
  expect(mfa[1]).toBeCloseTo((100 * 10) / 15);
  expect(backups).toEqual([40, 100]);
  expect(html).toContain("Immutable backups · 6 of 6 points (100%)");
});
