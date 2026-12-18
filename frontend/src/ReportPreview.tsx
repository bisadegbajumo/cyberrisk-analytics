import { ExposureSummary } from "./ExposureSummary";
import { AssessmentSummary } from "./AssessmentSummary";
import type { Preview } from "./demo";
import type { Business } from "./profiles";
import { money } from "./format";

type Props = { result: Preview; profile: Business; description: string };

export function ReportPreview({ result, profile, description }: Props) {
  const { decision, gaps, missingMfa } = result;
  return (
    <article className="paper">
      <div className="cap line">
        Cyber risk assessment <span>Draft · {profile.reference}</span>
      </div>
      <h1>{profile.name}</h1>
      {description}
      <AssessmentSummary result={result} />
      <h2>{decision} · Illustrative recommendation</h2>
      <p>
        {profile.incidents} previous{" "}
        {profile.incidents === 1 ? "incident" : "incidents"} in three years.{" "}
        {missingMfa
          ? "MFA is absent. Review required."
          : "The recommendation follows the demo score band."}
      </p>
      <h2>Recommended actions</h2>
      {gaps.length ? (
        <ol>
          {gaps.map((g) => (
            <li key={g.name}>{g.action}</li>
          ))}
        </ol>
      ) : (
        <p>Maintain current controls.</p>
      )}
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
