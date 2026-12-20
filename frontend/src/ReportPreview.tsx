import { ExposureSummary } from "./ExposureSummary";
import { AssessmentSummary, AssessmentNotes } from "./AssessmentSummary";
import type { Assessment } from "./assessment";
import type { Business } from "./profiles";
import { money } from "./format";

type Props = { result: Assessment; profile: Business; description: string };

export function ReportPreview({ result, profile, description }: Props) {
  return (
    <article className="paper">
      <div className="cap line">
        Cyber risk assessment <span>Draft · {profile.reference}</span>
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
