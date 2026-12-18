import type { Business } from "./profiles";

export const roles = [
  "Cloud",
  "Managed service",
  "Identity",
  "SaaS",
  "Other software",
] as const;
export const criticalities = [
  "Unknown",
  "Low",
  "Moderate",
  "High",
  "Critical",
] as const;
export const alternatives = ["Unknown", "Yes", "No"] as const;
export const failoverStates = [
  "Unknown",
  "Tested",
  "Partially tested",
  "Untested",
] as const;

export type Service = {
  role: (typeof roles)[number];
  name: string;
  primary: boolean;
  region: string | null;
  criticality: (typeof criticalities)[number];
  alternative: (typeof alternatives)[number];
  failover: (typeof failoverStates)[number];
};

export type Exposure = {
  services: Service[];
  rto_hours: number | null;
  rpo_hours: number | null;
  downtime_hours: number | null;
  dependent_revenue_pct: number | null;
  daily_extra_cost: number | null;
  requested_limit: number | null;
};

export function newService(role: Service["role"], name = ""): Service {
  return {
    role,
    name,
    primary: false,
    region: null,
    criticality: "Unknown",
    alternative: "Unknown",
    failover: "Unknown",
  };
}

export function servicesFor(business?: Business): Service[] {
  if (!business) return [];
  if (business.exposure) return business.exposure.services;
  // Older profiles have names only. Don't infer criticality, region or primary status.
  return [
    ...business.cloud_providers.map((name) => newService("Cloud", name)),
    ...business.dependencies.map((name) => newService("Other software", name)),
  ];
}

export function readExposure(data: FormData, services: Service[]): Exposure {
  function optional(key: string) {
    const value = data.get(key);
    return value === null || value === "" ? null : Number(value);
  }
  return {
    services: services.map((service) => ({
      ...service,
      name: service.name.trim(),
      region: service.region?.trim() || null,
    })),
    rto_hours: optional("rto_hours"),
    rpo_hours: optional("rpo_hours"),
    downtime_hours: optional("downtime_hours"),
    dependent_revenue_pct: optional("dependent_revenue_pct"),
    daily_extra_cost: optional("daily_extra_cost"),
    requested_limit: optional("requested_limit"),
  };
}

export function reviewPoints(exposure: Exposure) {
  const reviews: string[] = [];
  if (
    exposure.rto_hours !== null &&
    exposure.downtime_hours !== null &&
    exposure.rto_hours > exposure.downtime_hours
  )
    reviews.push("The recovery target exceeds the maximum tolerable downtime.");
  for (const s of exposure.services) {
    if (s.criticality !== "Critical") continue;
    const label = s.region ? s.name + " (" + s.region + ")" : s.name;
    if (s.alternative === "No")
      reviews.push(label + " is critical and has no alternative provider.");
    if (s.failover !== "Tested")
      reviews.push(
        label + " needs confirmation of a successful failover test.",
      );
  }
  return reviews;
}
