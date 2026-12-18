import { useState } from "react";
import { bands } from "./bands";

export function RiskGauge({ score }: { score: number }) {
  const [active, setActive] = useState<number | null>(null);
  return (
    <div className="gauge">
      <svg viewBox="0 0 220 119" role="group" aria-label="Risk bands">
        {bands.map(({ level, range, colour }, i) => (
          <path
            key={level}
            d="M14 110 A96 96 0 0 1 32.335 53.573"
            transform={`rotate(${36 * i} 110 110)`}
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

export function BandGuide({ level }: { level: string }) {
  return (
    <details className="guide">
      <summary>Risk bands and suggested actions</summary>
      {bands.map((band) => (
        <div key={band.level} className="row">
          <b>
            <span className="dot" style={{ background: band.colour }} />
            {band.level} · {band.range}
          </b>
          {level === band.level && <span className="tag">Current score</span>}
          <div>
            {band.meaning} {band.action}
          </div>
        </div>
      ))}
      <div className="dim">
        Missing MFA triggers referral even in the two lowest bands. These
        illustrative bands are not validated against commercial claims.
      </div>
    </details>
  );
}
