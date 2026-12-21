import type { Evidence } from "./useQuestionnaire";
import { ExposureSummary } from "./ExposureSummary";
import { AssessmentSummary, AssessmentNotes } from "./AssessmentSummary";
import type { Assessment } from "./assessment";
import type { Business } from "./profiles";
import { money } from "./format";

type Props = {
  savedAt?: string;
  evidence?: Evidence;
  result: Assessment;
  profile: Business;
  description: string;
};

export function ReportPreview({
  savedAt,
  evidence,
  result,
  profile,
  description,
}: Props) {
  return (
    <article className="paper">
      <div className="cap line">
        Cyber risk assessment{" "}
        <span>
          {savedAt ? "Saved " + savedAt : "Draft"} · {profile.reference}
        </span>
      </div>
      <h1>{profile.name}</h1>
      {description}
      <AssessmentSummary result={result} />
      <p>
        {profile.incidents} incidents over three years · Without safeguards{" "}
        {result.inherent}/100
      </p>
      <AssessmentNotes result={result} />
      <h2>Category scores</h2>
      {result.factors.map((f) => (
        <div className="line row" key={f.name}>
          {f.name}
          <b>{f.score}/100</b>
        </div>
      ))}
      <details className="guide">
        <summary>Control answers and evidence ({result.rows.length})</summary>
        {result.rows.map((row) => (
          <div className="row" key={row.key}>
            <div className="line">
              <b>{row.name}</b>
              {row.answer}
            </div>
            {evidence?.[row.key]?.trim() && (
              <div className="evidence-note">{evidence[row.key]}</div>
            )}
            {row.answer === "Partial" && (
              <div className="dim">{row.evidence}</div>
            )}
          </div>
        ))}
      </details>
      <h2>Insurance</h2>
      <div className="line row">
        Cyber claims (3 years)<b>{profile.claims}</b>
      </div>
      {profile.coverage ? (
        <>
          <div className="line row">
            Existing cover limit<b>{money(profile.coverage.limit)}</b>
          </div>
          <div className="line row">
            Policy excess<b>{money(profile.coverage.excess)}</b>
          </div>
        </>
      ) : (
        <div className="line row">
          Existing cyber insurance<b>No active cover</b>
        </div>
      )}
      <ExposureSummary profile={profile} />
    </article>
  );
}
