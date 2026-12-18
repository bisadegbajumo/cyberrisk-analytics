import { readExposure, type Exposure, type Service } from "./exposure";
export type Profile = {
  name: string;
  country: string;
  industry: string;
  revenue: number;
  employees: number;
  incidents: number;
  incident_notes: string;
  claims: number;
  claim_notes: string;
  sensitive_data: { kind: string; records: number }[];
  cloud_providers: string[];
  dependencies: string[];
  exposure?: Exposure | null;
  coverage: { limit: number; excess: number } | null;
};
export type Business = Profile & { reference: string; synthetic: true };

const url = "/api/businesses";
export type SearchPage = {
  items: Pick<Business, "reference" | "name">[];
  has_more: boolean;
};
export async function searchBusinesses(
  q: string,
  offset = 0,
  signal?: AbortSignal,
): Promise<SearchPage> {
  const params = new URLSearchParams({ q, offset: String(offset) });
  const response = await fetch(url + "/search?" + params, { signal });
  if (!response.ok) throw Error("Search unavailable");
  return response.json();
}

export async function getBusiness(reference: string): Promise<Business | null> {
  const response = await fetch(url + "/" + encodeURIComponent(reference));
  if (response.status === 404) return null;
  if (!response.ok) throw Error("Cannot load business");
  return response.json();
}

export async function initialBusiness(): Promise<Business | null> {
  const reference = location.hash.slice(1);
  if (reference.startsWith("CR-")) {
    const selected = await getBusiness(reference);
    if (selected) return selected;
  }
  const [first] = (await searchBusinesses("")).items;
  return first ? getBusiness(first.reference) : null;
}

export async function saveBusiness(
  profile: Profile,
  reference?: string,
): Promise<Business> {
  const response = await fetch(
    reference ? url + "/" + encodeURIComponent(reference) : url,
    {
      method: reference ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    },
  );
  if (response.status === 422) {
    const { detail } = await response.json();
    throw Error(detail[0].loc.slice(1).join(" · ") + " — " + detail[0].msg);
  }
  if (!response.ok)
    throw Error("Unable to save. Check the local API and try again.");
  return response.json();
}

export function fromForm(data: FormData, services?: Service[]): Profile {
  const text = (key: string) => String(data.get(key) ?? "").trim();
  const number = (key: string) => Number(text(key));
  const list = (key: string) =>
    Array.from(
      new Set(
        text(key)
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    );
  const counts = data.getAll("records");
  const exposure = services ? readExposure(data, services) : null;
  return {
    exposure,
    name: text("name"),
    industry: text("industry"),
    country: text("country"),
    employees: number("employees"),
    revenue: number("revenue"),
    incidents: number("incidents"),
    incident_notes: text("incident_notes"),
    claims: number("claims"),
    claim_notes: text("claim_notes"),
    cloud_providers: exposure
      ? [
          ...new Set(
            exposure.services
              .filter((s) => s.role === "Cloud")
              .map((s) => s.name),
          ),
        ]
      : list("cloud_providers"),
    dependencies: exposure
      ? [
          ...new Set(
            exposure.services
              .filter((s) => s.role !== "Cloud")
              .map((s) => s.name),
          ),
        ]
      : list("dependencies"),
    sensitive_data: data.getAll("kind").map((kind, i) => ({
      kind: String(kind).trim(),
      records: Number(counts[i]),
    })),
    coverage: data.has("insured")
      ? { limit: number("limit"), excess: number("excess") }
      : null,
  };
}
