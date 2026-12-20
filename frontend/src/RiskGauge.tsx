import { useState } from "react";
import { displayBands } from "./bands";

import type { Assessment } from "./assessment";
export function RiskGauge({
  score,
  ceilings,
}: {
  score: number;
  ceilings: Record<string, number>;
}) {
  const bands = displayBands(ceilings);
  const [active, setActive] = useState<number | null>(null);
  return (
    <div className="gauge">
      <svg viewBox="0 0 220 119" role="group" aria-label="Risk bands">
        {bands.map(({ level, range, colour, start, end }, i) => (
          <path
            key={level}
            d={`M14 110 A96 96 0 0 1 ${110 - 96 * Math.cos((Math.PI * (end - start)) / 100)} ${110 - 96 * Math.sin((Math.PI * (end - start)) / 100)}`}
            transform={`rotate(${1.8 * start} 110 110)`}
            fill="none"
            stroke={colour}
            strokeWidth={active === i ? 20 : 16}
            pathLength="100"
            strokeDasharray="96 101"
            strokeDashoffset="-2"
            tabIndex={0}
            role="img"
            aria-label={level + " risk, " + range}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setActive(null);
            }}
          />
        ))}
        <circle
          cx="14"
          cy="110"
          r="7"
          fill="var(--ink)"
          stroke="white"
          strokeWidth="3"
          pointerEvents="none"
          transform={`rotate(${score * 1.8} 110 110)`}
        />
      </svg>
      <div className="num">
        {score}
        <small> / 100</small>
      </div>
      {active !== null && (
        <div className="band-tip">
          {bands[active].level} · {bands[active].range}
        </div>
      )}
    </div>
  );
}

export function BandGuide({ result }: { result: Assessment }) {
  const bands = displayBands(result.bands);
  return (
    <details className="guide">
      <summary>Risk bands and suggested actions</summary>
      {bands.map((band) => (
        <div key={band.level} className="row">
          <b>
            <span className="dot" style={{ background: band.colour }} />
            {band.level} · {band.range}
          </b>
          {result.level === band.level && (
            <span className="tag">Current score</span>
          )}
          <div>{guidance[band.level]}</div>
        </div>
      ))}
      <div className="dim">
        Refer from {result.refer_from}. Decline from {result.decline_from} only
        if supported by confirmed evidence. Separate referral rules may apply
        even with a low score.
      </div>
    </details>
  );
}

const guidance: Record<string, string> = {
  "Very low": "Few indicators of risk. Confirm the evidence at renewal.",
  Low: "Address remaining gaps and check for mandatory referrals.",
  Moderate: "Review the largest contributors and request supporting evidence.",
  High: "Request a remediation plan and verify recovery arrangements.",
  Critical:
    "Escalate urgently and check whether the result depends on unknown answers.",
};
