import type { Preview } from "./demo";

export function AssessmentSummary({ result }: { result: Preview }) {
  const { score, level, complete, rows } = result;
  return (
    <div className="summary line" aria-live="polite">
      <b>
        {score}/100 · {level} risk
      </b>
      {complete} of {rows.length} controls implemented
    </div>
  );
}
