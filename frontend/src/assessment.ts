import { useEffect, useState } from "react";
import type { Business } from "./profiles";

export type Stage = "Implemented" | "Partial" | "Absent" | "Unknown";
export type ControlKey =
  | "mfa"
  | "backups"
  | "recovery"
  | "training"
  | "edr"
  | "pam"
  | "patching"
  | "vulnerability"
  | "segmentation"
  | "email"
  | "response"
  | "third_party";
export type Answers = Record<ControlKey, Stage> & {
  unresolved: "Yes" | "No" | "Unknown";
};
const unknown: Answers = {
  mfa: "Unknown",
  backups: "Unknown",
  recovery: "Unknown",
  training: "Unknown",
  edr: "Unknown",
  pam: "Unknown",
  patching: "Unknown",
  vulnerability: "Unknown",
  segmentation: "Unknown",
  email: "Unknown",
  response: "Unknown",
  third_party: "Unknown",
  unresolved: "Unknown",
};
const sample: Answers = {
  ...unknown,
  mfa: "Partial",
  pam: "Partial",
  patching: "Partial",
  segmentation: "Partial",
  response: "Partial",
  email: "Implemented",
  backups: "Absent",
  recovery: "Partial",
  training: "Partial",
  edr: "Implemented",
  unresolved: "Unknown",
};
export function initialAnswers(reference: string) {
  return reference === "CR-2026-0142" ? sample : unknown;
}

type Row = {
  key: ControlKey;
  name: string;
  question: string;
  evidence: string;
  action: string;
  answer: Stage;
  value: number;
};
export type Assessment = {
  version: string;
  score: number;
  level: string;
  bands: Record<string, number>;
  stages: Stage[];
  decision: "Accept" | "Refer" | "Decline";
  reasons: string[];
  missing: string[];
  actions: string[];
  drivers: {
    key: string;
    category: string;
    explanation: string;
    points: number;
    maximum: number;
    action: string | null;
    questions: string[];
  }[];
  frequency: number;
  severity: number;
  inherent: number;
  refer_from: number;
  decline_from: number;
  factors: {
    name: string;
    score: number;
    value: number;
    maximum: number;
    frequency_weight: number;
    severity_weight: number;
  }[];
  rows: Row[];
};

export function groupControls(result: Assessment) {
  return Object.fromEntries(
    result.stages.map((stage) => [
      stage,
      result.rows.filter((row) => row.answer === stage),
    ]),
  );
}

// A late response for another profile or previous answer must never replace the active result.
export function useAssessment(profile: Business | null, answers?: Answers) {
  const [retry, setRetry] = useState(0);
  const [response, setResponse] = useState<{
    profile: Business;
    answers: Answers;
    retry: number;
    result?: Assessment;
  }>();
  useEffect(() => {
    if (!profile || !answers) return;
    const controller = new AbortController();
    async function load(business: Business, answers: Answers) {
      try {
        const res = await fetch(
          "/api/businesses/" +
            encodeURIComponent(business.reference) +
            "/assessment",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(answers),
            signal: controller.signal,
          },
        );
        if (!res.ok) throw Error("Assessment unavailable");
        const result: Assessment = await res.json();
        if (!controller.signal.aborted)
          setResponse({ profile: business, answers, retry, result });
      } catch {
        if (!controller.signal.aborted)
          setResponse({ profile: business, answers, retry });
      }
    }
    load(profile, answers);
    return () => controller.abort();
  }, [profile, answers, retry]);
  const current =
    response?.profile === profile &&
    response?.answers === answers &&
    response?.retry === retry;
  return {
    form:
      response && response.profile === profile ? response.result : undefined,
    result: current ? response.result : undefined,
    failed: current && !response.result,
    retry: () => setRetry((n) => n + 1),
  };
}
