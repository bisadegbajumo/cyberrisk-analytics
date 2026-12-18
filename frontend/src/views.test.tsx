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
