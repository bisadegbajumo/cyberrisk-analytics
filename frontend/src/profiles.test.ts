import { expect, test } from "vitest";
import { fromForm } from "./profiles";

test("keeps each record count with its type and drops repeated providers", () => {
  const form = new FormData();
  form.set("cloud_providers", "AWS, Azure , AWS, ");
  for (const [kind, records] of [
    ["Staff", "36"],
    ["Customers", "4800"],
  ]) {
    form.append("kind", kind);
    form.append("records", records);
  }
  const values = fromForm(form);
  expect(values.sensitive_data).toEqual([
    { kind: "Staff", records: 36 },
    { kind: "Customers", records: 4800 },
  ]);
  expect(values.cloud_providers).toEqual(["AWS", "Azure"]);
});
test("disabling cover removes stale limits", () => {
  const form = new FormData();
  form.set("limit", "1000000");
  form.set("excess", "0");
  form.set("insured", "on");
  expect(fromForm(form).coverage).toEqual({ limit: 1000000, excess: 0 });
  form.delete("insured");
  expect(fromForm(form).coverage).toBeNull();
});
