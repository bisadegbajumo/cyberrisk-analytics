import type { Business } from "./profiles";
export const money = (n: number) => "£" + n.toLocaleString("en-GB");

export function describe(profile: Business) {
  return [
    profile.industry,
    profile.country,
    money(profile.revenue) + " revenue",
    profile.employees + " employees",
  ].join("　·　");
}
