import { useMemo, useState } from "react";
import {
  useAssessment,
  type Answers,
  type Assessment,
  type ControlKey,
} from "./assessment";
import type { Business } from "./profiles";

export function withImprovements(
  answers: Answers,
  selected: ControlKey[],
): Answers {
  const scenario = { ...answers };
  for (const key of selected) scenario[key] = "Implemented";
  return scenario;
}

type Props = { profile: Business; answers: Answers; result: Assessment };

export function ControlScenario({ profile, answers, result }: Props) {
  const [selected, setSelected] = useState<ControlKey[]>([]);
  const scenario = useMemo(
    () => (selected.length ? withImprovements(answers, selected) : undefined),
    [answers, selected],
  );
  const { result: preview, failed, retry } = useAssessment(profile, scenario);
  const available = result.rows.filter((row) => row.answer !== "Implemented");
  if (!available.length)
    return (
      <p>
        All controls are marked Implemented. Review any remaining exposure and
        incident history.
      </p>
    );
  return (
    <>
      <p>
        Choose controls to model as fully implemented. Unknown answers are
        assumptions in this preview. Your questionnaire and report stay
        unchanged.
      </p>
      <div className="scenario-options">
        {available.map((row) => (
          <label key={row.key}>
            <input
              type="checkbox"
              checked={selected.includes(row.key)}
              onChange={(e) =>
                setSelected(
                  e.target.checked
                    ? [...selected, row.key]
                    : selected.filter((key) => key !== row.key),
                )
              }
            />
            <span>
              {row.name} <small className="dim">· {row.answer}</small>
            </span>
          </label>
        ))}
      </div>
      {scenario && (
        <div className="line wide">
          <b>{selected.length} selected</b>
          <button className="link" onClick={() => setSelected([])}>
            Reset preview
          </button>
        </div>
      )}
      <div aria-live="polite">
        {failed ? (
          <p role="alert">
            Preview unavailable. <button onClick={retry}>Retry</button>
          </p>
        ) : preview ? (
          <div className="scenario-result">
            <div className="line">
              <b>
                Score {result.score} → {preview.score} · {preview.level}
              </b>
              <b>
                {result.decision} → {preview.decision}
              </b>
            </div>
            <div>
              Frequency {result.frequency} → {preview.frequency} · Severity{" "}
              {result.severity} → {preview.severity}
            </div>
            <ul>
              {preview.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        ) : scenario ? (
          <p>Calculating preview…</p>
        ) : null}
      </div>
    </>
  );
}
