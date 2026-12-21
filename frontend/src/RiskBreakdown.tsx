import { ChevronDown } from "lucide-react";
import type { Assessment } from "./assessment";

const explanations: Record<string, string> = {
  "Identity and access":
    "Account protection and limits on administrator access affect how easily an account can be misused.",
  "Endpoint and network":
    "Device monitoring, maintenance, email filtering and network boundaries affect exposure and the spread of incidents.",
  "Data protection":
    "Record volume measures the scale of data exposure. Protected backups affect the ability to recover data.",
  "Business resilience":
    "Training, response and recovery arrangements influence disruption to revenue-generating operations.",
  "Third-party exposure":
    "This combines supplier oversight with the highest individual service risk. Other suppliers cannot dilute that risk.",
  "Incident history":
    "The number of incidents over three years contributes points. Unresolved cases can also trigger referral.",
};

export function RiskBreakdown({ result }: { result: Assessment }) {
  const scale = Math.max(...result.factors.map((factor) => factor.maximum));
  return (
    <article className="wide breakdown">
      <div className="line">
        <h2>Risk breakdown</h2>
        <span className="dim">
          Weighted points / maximum · Expand a category for details
        </span>
      </div>
      {result.factors.map((factor) => (
        <details key={factor.name}>
          <summary className="bar">
            <span>
              {factor.name}
              <small className="dim">{factor.score}/100</small>
            </span>
            <span
              className="rail"
              aria-hidden="true"
              style={{ width: (100 * factor.maximum) / scale + "%" }}
            >
              <span
                style={{ width: (100 * factor.value) / factor.maximum + "%" }}
              />
            </span>
            <b>
              {factor.value}
              <span className="dim"> / {factor.maximum}</span>
            </b>
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="factor-details">
            <div>{explanations[factor.name]}</div>
            <p className="dim">
              Weight in frequency {factor.frequency_weight}% · Weight in
              severity {factor.severity_weight}%
            </p>
            {result.drivers
              .filter((driver) => driver.category === factor.name)
              .map((driver) => (
                <div key={driver.key} className="row">
                  <div className="line">
                    <b>{driver.explanation}</b>
                    <span>
                      {driver.points} / {driver.maximum} pts
                    </span>
                  </div>
                  {driver.questions.map((question, i) => (
                    <div key={i}>{question}</div>
                  ))}
                  {driver.action && <div>{driver.action}</div>}
                </div>
              ))}
          </div>
        </details>
      ))}
    </article>
  );
}
