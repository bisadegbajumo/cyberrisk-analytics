import { test, expect } from "vitest";
import {
  newService,
  readExposure,
  reviewPoints,
  servicesFor,
} from "./exposure";
import { fromForm } from "./profiles";

test("legacy names carry forward without invented metadata", () => {
  const business = {
    ...fromForm(new FormData()),
    reference: "TEST",
    synthetic: true as const,
    cloud_providers: ["AWS"],
    dependencies: ["Billing"],
  };
  expect(servicesFor(business)).toEqual([
    newService("Cloud", "AWS"),
    newService("Other software", "Billing"),
  ]);
});
test("blank amounts stay unknown and zeroes are explicit", () => {
  const data = new FormData();
  data.set("daily_extra_cost", "0");
  data.set("rpo_hours", "0.25");
  data.set("requested_limit", "");
  expect(readExposure(data, [])).toMatchObject({
    daily_extra_cost: 0,
    rpo_hours: 0.25,
    requested_limit: null,
    dependent_revenue_pct: null,
  });
});
test("review prompts follow declared dependencies and recovery assumptions", () => {
  const exposure = readExposure(new FormData(), [
    newService("Cloud", "Example"),
  ]);
  expect(reviewPoints(exposure)).toEqual([]);
  exposure.rto_hours = 8;
  exposure.downtime_hours = 4;
  exposure.services[0].criticality = "Critical";
  exposure.services[0].alternative = "No";
  expect(reviewPoints(exposure)).toHaveLength(3);
  exposure.downtime_hours = 8;
  exposure.services[0].alternative = "Yes";
  exposure.services[0].failover = "Tested";
  expect(reviewPoints(exposure)).toEqual([]);
});
