import { AssessmentSummary } from "./AssessmentSummary";
import type { Assessment, Answers, Stage } from "./assessment";
import type { Evidence, useQuestionnaire } from "./useQuestionnaire";

type Props = {
  result: Assessment;
  answers: Answers;
  onChange: (answers: Answers) => void;
  incidents: number;
  evidence: Evidence;
  onEvidence: (notes: Evidence) => void;
  pending: boolean;
  status: ReturnType<typeof useQuestionnaire>["status"];
  save: () => void;
};

const prompts: Record<Stage, string> = {
  Implemented: "What evidence supports this answer?",
  Partial: "What remains uncovered and when will it be addressed?",
  Absent: "What interim arrangements are in place and who owns the next step?",
  Unknown: "Who can confirm this and when?",
};

export function SecurityControls({
  result,
  answers,
  onChange,
  incidents,
  evidence,
  onEvidence,
  pending,
  status,
  save,
}: Props) {
  const saving = status === "saving";
  const reviewed = result.rows.filter(
    (row) => answers[row.key] !== "Unknown",
  ).length;
  return (
    <>
      <article className="questionnaire">
        <div className="line">
          <h2>Control assessment</h2>
          <span className="tag">
            {reviewed} of {result.rows.length} known
          </span>
        </div>
        <p className="dim">
          Select Partial for incomplete coverage and Unknown if you cannot
          confirm the answer. Evidence notes are optional and do not affect the
          score. Use synthetic information only.
        </p>
        {result.rows.map(
          ({ key, name, question, evidence: request, action, value }) => {
            const stage = answers[key];
            return (
              <div className="row" key={key}>
                <label className="line">
                  <span>
                    <b>{name}</b>
                    <span className="dim">{question}</span>
                  </span>
                  <select
                    aria-label={name}
                    disabled={saving}
                    value={stage}
                    onChange={(event) =>
                      onChange({ ...answers, [key]: event.target.value })
                    }
                  >
                    {result.stages.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <details>
                  <summary>
                    {stage === "Unknown"
                      ? "Follow up"
                      : "Evidence and follow-up"}
                    {evidence[key]?.trim() ? " · Note added" : ""}
                  </summary>
                  {!pending && (
                    <small className="dim">
                      Risk penalty · {value}/100 before weighting
                    </small>
                  )}
                  <div>{request}</div>
                  {(stage === "Partial" || stage === "Absent") && (
                    <div>{action}</div>
                  )}
                  <label>
                    {prompts[stage]}
                    <textarea
                      aria-label={name + " evidence notes"}
                      disabled={saving}
                      maxLength={2000}
                      value={evidence[key] ?? ""}
                      placeholder="Evidence reference, review date or next step"
                      onChange={(event) =>
                        onEvidence({ ...evidence, [key]: event.target.value })
                      }
                    />
                  </label>
                </details>
              </div>
            );
          },
        )}
        {incidents > 0 && (
          <label className="line row">
            Any unresolved incidents?
            <select
              disabled={saving}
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
      <div className="draft-actions">
        {pending ? (
          <p role="status">Calculating assessment…</p>
        ) : (
          <AssessmentSummary result={result} />
        )}
        <div className="line">
          <span role={status === "failed" ? "alert" : "status"}>
            {status === "failed"
              ? "Save failed. Your changes are still here. Try again."
              : status === "saved"
                ? "Draft saved locally"
                : saving
                  ? "Saving…"
                  : status === "edited"
                    ? "Unsaved changes"
                    : "Draft not yet saved"}
          </span>
          <button
            className="primary"
            disabled={saving || status === "saved"}
            onClick={save}
          >
            Save draft
          </button>
        </div>
      </div>
    </>
  );
}
