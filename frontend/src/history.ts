import type { Answers, Assessment } from "./assessment";
import type { Business } from "./profiles";
import type { Evidence } from "./useQuestionnaire";

export type Review = {
  profile: Business;
  answers: Answers;
  evidence: Evidence;
  version: string;
};

export type Summary = Pick<
  Assessment,
  "score" | "version" | "decision" | "level"
> & {
  id: string;
  reference: string;
  created_at: string;
};

export type Snapshot = Omit<Review, "version"> & {
  id: string;
  created_at: string;
  result: Assessment;
};

function businessUrl(reference: string) {
  return "/api/businesses/" + encodeURIComponent(reference);
}

export function archiveUrl(reference: string) {
  return businessUrl(reference) + "/assessments";
}

export function timestamp(value: string) {
  return (
    new Date(value).toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "medium",
      timeZone: "UTC",
    }) + " UTC"
  );
}

export async function submitReview(review: Review, pdf: boolean) {
  const root = businessUrl(review.profile.reference);
  const response = await fetch(
    root + (pdf ? "/assessment/pdf" : "/assessments"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(review),
    },
  );
  if (response.status === 409)
    throw Error(
      "The business or model changed. Save any questionnaire edits and reload before continuing.",
    );
  if (!response.ok)
    throw Error("Report unavailable. Check the local API and try again.");
  if (!pdf) return (await response.json()) as Summary;
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = "CyberRisk-" + review.profile.reference + "-draft.pdf";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export async function readHistory<T>(
  url: string,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error("History unavailable");
  return response.json();
}

export function compare(current: Assessment, previous: Assessment) {
  return current.factors.map((factor) => ({
    name: factor.name,
    before: previous.factors.find((old) => old.name === factor.name)?.score,
    after: factor.score,
  }));
}
