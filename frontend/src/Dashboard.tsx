import { useState } from "react";
import { MaturityRows } from "./MaturityRows";
import { RiskGauge, BandGuide } from "./RiskGauge";
import { groupControls, type Answers, type Assessment } from "./assessment";
import type { Business } from "./profiles";
import { ControlScenario } from "./ControlScenario";
import { RiskBreakdown } from "./RiskBreakdown";

type Props = {
  result: Assessment;
  answers: Answers;
  profile: Business;
  review: () => void;
  editProfile: () => void;
};

function UnderwritingReview({
  result,
  review,
  editProfile,
}: Pick<Props, "result" | "review" | "editProfile">) {
  const [section, setSection] = useState("Decision");
  const sections = [
    {
      name: "Decision",
      title: "Why " + result.decision.toLowerCase() + "?",
      items: result.reasons,
    },
    {
      name: "Missing information",
      title: "Information to verify",
      items: result.missing,
    },
    {
      name: "Actions",
      title: "Recommended improvements",
      items: result.actions,
    },
  ];
  const current = sections.find((item) => item.name === section)!;
  const top = result.drivers.filter((driver) => driver.points > 0).slice(0, 3);
  return (
    <article className="wide review-grid">
      <div>
        <h2>Top risk drivers</h2>
        {top.length ? (
          top.map((driver) => (
            <div className="row" key={driver.key}>
              <div className="line">
                <b>{driver.explanation}</b>
                <b>{driver.points} pts</b>
              </div>
              <span className="dim">
                {driver.category}
                {driver.questions.length > 0 && " · Evidence requested"}
              </span>
            </div>
          ))
        ) : (
          <p>No factors contribute risk points.</p>
        )}
      </div>
      <div>
        <div
          className="review-options"
          role="group"
          aria-label="Underwriting review"
        >
          {sections.map((item) => (
            <button
              key={item.name}
              aria-pressed={section === item.name}
              onClick={() => setSection(item.name)}
            >
              {item.name} ({item.items.length})
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <h2>{current.title}</h2>
          {current.items.length ? (
            <ul>
              {current.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          ) : (
            <p>
              {section === "Actions"
                ? "No improvements suggested. Check for outstanding evidence."
                : "No information gaps flagged by the model."}
            </p>
          )}
        </div>
        <div className="line">
          <button className="link" onClick={review}>
            Review controls →
          </button>
          <button className="link" onClick={editProfile}>
            Review profile →
          </button>
        </div>
      </div>
    </article>
  );
}

export function Dashboard({
  result,
  profile,
  answers,
  review,
  editProfile,
}: Props) {
  const { level, score, decision, rows } = result;
  const groups = groupControls(result);
  const complete = groups.Implemented.length;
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
          <div className="dim score-caption">
            Current score with reported safeguards
          </div>
        </article>
        <article>
          <div className="line">
            <h2>Security control maturity</h2>
            <button className="link" onClick={review}>
              Edit answers →
            </button>
          </div>
          <div className="big">
            {Math.round((100 * complete) / rows.length)}%{" "}
            <span className="dim">
              fully implemented · {complete} of {rows.length}
            </span>
          </div>
          <MaturityRows groups={groups} />
        </article>
      </div>
      <UnderwritingReview
        result={result}
        review={review}
        editProfile={editProfile}
      />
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
            ["Modelled reduction", result.inherent - score + " pts"],
          ].map(([label, value]) => (
            <div key={label}>
              {label}
              <b>{value}</b>
            </div>
          ))}
        </div>
        <div className="dim">
          Frequency reflects incident drivers and severity reflects potential
          impact. The reduction compares the current score with a scenario
          without controls or service fallback arrangements. These figures are
          illustrative. They do not estimate claim probabilities or financial
          losses.
        </div>
        <details className="guide">
          <summary>What if controls improve?</summary>
          <ControlScenario
            profile={profile}
            answers={answers}
            result={result}
          />
        </details>
      </article>
      <RiskBreakdown result={result} />
      <BandGuide result={result} />
    </>
  );
}
