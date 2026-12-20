import { MaturityRows } from "./MaturityRows";
import { RiskGauge, BandGuide } from "./RiskGauge";
import { groupControls, type Assessment } from "./assessment";
import { AssessmentNotes } from "./AssessmentSummary";
export function Dashboard({
  result,
  review,
}: {
  result: Assessment;
  review: () => void;
}) {
  const { level, score, decision, rows, factors } = result;
  const groups = groupControls(result);
  const complete = groups.Implemented.length;
  const scale = Math.max(...factors.map((factor) => factor.maximum));
  return (
    <>
      <div className="pair">
        <article>
          <div className="line">
            <h2>Cyber risk score</h2>
            <span
              className={"tag " + (score >= result.refer_from ? "amber" : "")}
            >
              {level}
            </span>
          </div>
          <RiskGauge score={score} ceilings={result.bands} />
          <div className="decision">
            {decision} · Preliminary recommendation
          </div>
        </article>
        <article>
          <h2>Security control maturity</h2>
          <div className="big">
            {Math.round((100 * complete) / rows.length)}%{" "}
            <span className="dim">fully implemented</span>
          </div>
          <MaturityRows groups={groups} />
        </article>
      </div>
      <article className="wide">
        <div className="line">
          <h2>Relative risk indicators</h2>
          <span className="dim">Out of 100 · Model {result.version}</span>
        </div>
        <div className="indicator-grid">
          {[
            ["Frequency", result.frequency],
            ["Severity", result.severity],
            ["Without safeguards", result.inherent],
          ].map(([label, value]) => (
            <div key={label}>
              {label}
              <b>{value}</b>
            </div>
          ))}
        </div>
        <div className="dim">
          Frequency reflects incident drivers. Severity reflects potential
          impact. The last figure assumes controls and fallback arrangements are
          absent.
        </div>
      </article>
      <BandGuide result={result} />
      <article className="wide">
        <div className="line">
          <h2>Risk breakdown</h2>
          <span className="dim">
            Weighted points · Track length shows the maximum
          </span>
        </div>
        {factors.map(({ name, value, maximum, score: categoryScore }) => {
          const percent = categoryScore;
          return (
            <div
              key={name}
              className="bar"
              title={`${name} · ${value} of ${maximum} points (${percent}%)`}
            >
              <span>
                {name}
                <small className="dim" style={{ display: "block" }}>
                  {categoryScore}/100
                </small>
              </span>
              <div
                className="rail"
                aria-hidden="true"
                style={{ width: (100 * maximum) / scale + "%" }}
              >
                <div style={{ width: (100 * value) / maximum + "%" }} />
              </div>
              <b>
                {value}
                <span className="dim"> / {maximum}</span>
              </b>
            </div>
          );
        })}
      </article>
      <details className="guide">
        <summary>How each factor contributes</summary>
        {result.drivers.map((driver) => (
          <div key={driver.key} className="line row">
            <span>
              {driver.explanation}
              <small className="dim" style={{ display: "block" }}>
                {driver.category}
              </small>
            </span>
            <b>{driver.points} pts</b>
          </div>
        ))}
      </details>
      <article className="wide">
        <AssessmentNotes result={result} />
        <button className="link" onClick={review}>
          Review controls →
        </button>
      </article>
    </>
  );
}
