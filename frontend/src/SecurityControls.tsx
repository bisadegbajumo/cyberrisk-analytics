import { AssessmentSummary } from "./AssessmentSummary";
import type { Preview } from "./demo";

type Props = {
  result: Preview;
  answers: number[];
  onChange: (answers: number[]) => void;
};

export function SecurityControls({ result, answers, onChange }: Props) {
  const { rows, complete } = result;
  function updateAnswer(index: number, choice: number) {
    onChange(answers.map((answer, i) => (i === index ? choice : answer)));
  }
  return (
    <>
      <article>
        <div className="line">
          <h2>Control assessment</h2>
          <span className="tag">
            {complete} of {rows.length} complete
          </span>
        </div>
        {rows.map((r, i) => (
          <label className="line row" key={r.name}>
            <span>
              <b>{r.name}</b>
              <span className="dim" style={{ display: "block" }}>
                {r.value ? "+" + r.value + " demo points" : "✓ In place"}
              </span>
            </span>
            <select
              aria-label={r.name}
              value={answers[i]}
              onChange={(e) => updateAnswer(i, e.target.selectedIndex)}
            >
              {r.choices.map((s, k) => (
                <option key={s} value={k}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        ))}
      </article>
      <AssessmentSummary result={result} />
    </>
  );
}
