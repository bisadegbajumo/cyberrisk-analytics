import { AssessmentSummary } from "./AssessmentSummary";
import type { Assessment, Answers } from "./assessment";

type Props = {
  result: Assessment;
  answers: Answers;
  onChange: (answers: Answers) => void;
  incidents: number;
};
export function SecurityControls({
  result,
  answers,
  onChange,
  incidents,
}: Props) {
  return (
    <>
      <article>
        <h2>Control assessment</h2>
        <p className="dim">
          Choose Unknown when evidence is missing. The model assigns a
          provisional penalty and flags it for review.
        </p>
        {result.rows.map((row) => (
          <label className="line row" key={row.key}>
            <span>
              <b>{row.name}</b>
              <span className="dim" style={{ display: "block" }}>
                Risk penalty · {row.value}/100
              </span>
            </span>
            <select
              aria-label={row.name}
              value={answers[row.key]}
              onChange={(event) =>
                onChange({ ...answers, [row.key]: event.target.value })
              }
            >
              {result.stages.map((stage) => (
                <option key={stage}>{stage}</option>
              ))}
            </select>
          </label>
        ))}
        {incidents > 0 && (
          <label className="line row">
            Any unresolved incidents?
            <select
              value={answers.unresolved}
              onChange={(e) =>
                onChange({
                  ...answers,
                  unresolved: e.target.value as Answers["unresolved"],
                })
              }
            >
              <option>Unknown</option>
              <option>Yes</option>
              <option>No</option>
            </select>
          </label>
        )}
      </article>
      <AssessmentSummary result={result} />
    </>
  );
}
