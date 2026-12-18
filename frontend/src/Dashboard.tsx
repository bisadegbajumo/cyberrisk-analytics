import { RiskGauge, BandGuide } from "./RiskGauge";
import type { Preview } from "./demo";
export function Dashboard({
  result,
  review,
}: {
  result: Preview;
  review: () => void;
}) {
  const { level, score, decision, complete, rows, factors, gaps } = result;
  return (
    <>
      <div className="pair">
        <article>
          <div className="line">
            <h2>Cyber risk score</h2>
            <span className={"tag " + (score > 40 ? "amber" : "")}>
              {level}
            </span>
          </div>
          <RiskGauge score={score} />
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
          {Object.entries(result.maturity).map(([label, count]) => (
            <div className="line row" key={label}>
              {label}
              <b>{count}</b>
            </div>
          ))}
        </article>
      </div>
      <BandGuide level={level} />
      <article className="wide">
        <div className="line">
          <h2>Risk breakdown</h2>
          <span className="dim">Demo points before scaling</span>
        </div>
        {factors.map((r) => (
          <div key={r.name} className="bar">
            <span>{r.name}</span>
            <div className="rail">
              <div style={{ width: (r.value / 15) * 100 + "%" }} />
            </div>
            <b>{r.value}</b>
          </div>
        ))}
      </article>
      <div className="summary line">
        <div>
          <b>
            {gaps.length} control {gaps.length === 1 ? "gap" : "gaps"}
          </b>
          <br />
          {gaps[0]?.action ?? "All five controls are in place."}
        </div>
        <button className="link" onClick={review}>
          Review controls →
        </button>
      </div>
    </>
  );
}
