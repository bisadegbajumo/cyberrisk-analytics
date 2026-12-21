import { useState } from "react";
import { Download, Bookmark } from "lucide-react";
import { submitReview, type Review } from "./history";

export function ReportActions({
  review,
  onSaved,
  busy,
  setBusy,
}: {
  review: Review;
  onSaved: () => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
}) {
  const [error, setError] = useState("");
  async function submit(pdf: boolean) {
    setError("");
    setBusy(true);
    try {
      await submitReview(review, pdf);
      if (!pdf) onSaved();
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Connection lost. Check assessment history before retrying."
          : err instanceof Error
            ? err.message
            : "Unable to prepare the report.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="report-actions">
      <div className="line">
        <h2>Current assessment</h2>
        <div className="line">
          <button disabled={busy} onClick={() => submit(true)}>
            <Download size={16} /> Download draft PDF
          </button>
          <button
            disabled={busy}
            className="primary"
            onClick={() => submit(false)}
          >
            <Bookmark size={16} /> Save assessment
          </button>
        </div>
      </div>
      <div className="dim">
        Saving creates a permanent record of the current answers and notes,
        including unsaved edits. Your editable questionnaire draft stays
        separate.
      </div>
      {busy && <div role="status">Preparing report…</div>}
      {error && <div role="alert">{error}</div>}
    </article>
  );
}
