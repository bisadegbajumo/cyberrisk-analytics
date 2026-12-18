import { MaturityRows } from "./MaturityRows";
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
  const scale = Math.max(...factors.map((factor) => factor.maximum));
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
          <MaturityRows groups={result.groups} />
        </article>
      </div>
      <BandGuide level={level} />
      <article className="wide">
        <div className="line">
          <h2>Risk breakdown</h2>
          <span className="dim">
            Green shows risk points · Track length shows the maximum
          </span>
        </div>
        {factors.map(({ name, value, maximum }) => {
          const percent = Math.round((100 * value) / maximum);
          return (
            <div
              key={name}
              className="bar"
              title={`${name} · ${value} of ${maximum} points (${percent}%)`}
            >
              <span>{name}</span>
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
