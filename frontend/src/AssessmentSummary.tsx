import type { Assessment } from "./assessment";

export function AssessmentSummary({ result }: { result: Assessment }) {
  return (
    <div className="summary line" aria-live="polite">
      <b>
        {result.score}/100 · {result.level} risk
      </b>
      <span>
        Frequency {result.frequency} · Severity {result.severity}
      </span>
      <b>{result.decision}</b>
    </div>
  );
}

export function AssessmentNotes({ result }: { result: Assessment }) {
  return (
    <>
      <h2>Why {result.decision.toLowerCase()}?</h2>
      <ul>
        {result.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      {result.missing.length > 0 && (
        <>
          <h2>Information to verify</h2>
          <ul>
            {result.missing.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </>
      )}
      <h2>Recommended actions</h2>
      {result.actions.length ? (
        <ol>
          {result.actions.map((action) => (
            <li key={action}>{action}</li>
          ))}
        </ol>
      ) : (
        <p>Maintain verified controls and revisit any missing evidence.</p>
      )}
      <div className="dim">
        Model {result.version} · Relative indicators out of 100. No claim
        probabilities or financial loss estimates.
      </div>
    </>
  );
}
