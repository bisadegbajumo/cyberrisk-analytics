import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import {
  archiveUrl,
  compare,
  readHistory,
  timestamp,
  type Snapshot,
  type Summary,
} from "./history";
import { ReportPreview } from "./ReportPreview";
import { describe } from "./format";

function useRecord<T>(url: string) {
  const [state, setState] = useState<{ url: string; data?: T }>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    readHistory<T>(url, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ url, data });
      })
      .catch(() => {
        if (!controller.signal.aborted) setState({ url });
      });
    return () => controller.abort();
  }, [url, attempt]);
  const current = state?.url === url ? state : undefined;
  return {
    data: current?.data,
    status:
      current && !current.data ? (
        <p role="alert">
          Could not load the archive.{" "}
          <button
            onClick={() => {
              setState(undefined);
              retry((n) => n + 1);
            }}
          >
            Retry
          </button>
        </p>
      ) : (
        <p role="status">Loading saved assessment…</p>
      ),
  };
}

export function Trend({
  records,
  selected,
  choose,
}: {
  records: Summary[];
  selected: string;
  choose: (id: string) => void;
}) {
  return (
    <div className="trend" role="group" aria-label="Scores in save order">
      {records
        .slice(0, 12)
        .reverse()
        .map((record) => (
          <button
            key={record.id}
            aria-pressed={selected === record.id}
            onClick={() => choose(record.id)}
            title={timestamp(record.created_at) + " · " + record.decision}
            aria-label={
              timestamp(record.created_at) +
              " · " +
              record.score +
              " out of 100 · " +
              record.decision
            }
          >
            <b>{record.score}</b>
            <span className="trend-track">
              <span style={{ height: record.score + "%" }} />
            </span>
            <small>
              {record.created_at.slice(8, 10)}/{record.created_at.slice(5, 7)}
            </small>
          </button>
        ))}
    </div>
  );
}

function difference(now: number, then: number) {
  const delta = now - then;
  return delta === 0 ? "No change" : (delta > 0 ? "+" : "") + delta + " pts";
}

export function Comparison({
  before,
  after,
}: {
  before: Snapshot;
  after: Snapshot;
}) {
  const old = before.result,
    current = after.result;
  const changed = current.rows.filter((row) =>
    old.rows.some((r) => r.key === row.key && r.answer !== row.answer),
  );
  return (
    <>
      {old.version !== current.version && (
        <p role="alert">
          Different scoring versions. Changes may reflect model revisions.
        </p>
      )}
      <div className="indicator-grid">
        <div>
          Score change<b>{difference(current.score, old.score)}</b>
        </div>
        <div>
          Frequency
          <b>
            {old.frequency} → {current.frequency}
          </b>
        </div>
        <div>
          Severity
          <b>
            {old.severity} → {current.severity}
          </b>
        </div>
        <div>
          Decision
          <b>
            {old.decision} → {current.decision}
          </b>
        </div>
      </div>
      <table className="comparison">
        <thead>
          <tr>
            <th>Category</th>
            <th>Earlier</th>
            <th>Selected</th>
            <th>Change</th>
          </tr>
        </thead>
        <tbody>
          {compare(current, old).map((row) => (
            <tr key={row.name}>
              <td>{row.name}</td>
              <td>{row.before ?? "—"}</td>
              <td>{row.after}</td>
              <td>
                {row.before == null ? "—" : difference(row.after, row.before)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <details className="guide">
        <summary>Control changes ({changed.length})</summary>
        {changed.map((row) => (
          <div key={row.key} className="line row">
            {row.name}
            <b>
              {old.rows.find((r) => r.key === row.key)?.answer} → {row.answer}
            </b>
          </div>
        ))}
        {!changed.length && <p>Control statuses are unchanged.</p>}
        <p className="dim">
          Business exposure and incident information can also affect the result.
        </p>
      </details>
    </>
  );
}

function options(items: Summary[]) {
  return items.map((s) => (
    <option key={s.id} value={s.id}>
      {timestamp(s.created_at)} · {s.score}/100 · {s.decision} ·{" "}
      {s.id.slice(0, 6)}
    </option>
  ));
}

export function AssessmentHistory({
  reference,
  openPreview,
}: {
  reference: string;
  openPreview: () => void;
}) {
  const url = archiveUrl(reference);
  const { data: records, status } = useRecord<Summary[]>(url);
  const [selection, setSelection] = useState("");
  const [baseline, setBaseline] = useState("");
  const selected = records?.find((r) => r.id === selection) ?? records?.[0];
  const older =
    records && selected ? records.slice(records.indexOf(selected) + 1) : [];
  const earlier = older.find((r) => r.id === baseline) ?? older[0];
  const current = useRecord<Snapshot>(selected ? url + "/" + selected.id : "");
  const previous = useRecord<Snapshot>(earlier ? url + "/" + earlier.id : "");
  function choose(id: string) {
    setSelection(id);
    setBaseline("");
  }
  if (!records) return status;
  if (!selected)
    return (
      <article>
        <h2>No saved assessments</h2>
        <p>
          Save an assessment from Report preview to start tracking risk over
          time.
        </p>
        <button className="primary" onClick={openPreview}>
          Open report preview
        </button>
      </article>
    );
  return (
    <>
      <article>
        <div className="line">
          <h2>Score history · {records.length} saved</h2>
          <button className="link" onClick={openPreview}>
            Review current assessment →
          </button>
        </div>
        <p className="dim">
          Latest {Math.min(records.length, 12)} in save order · Higher scores
          indicate greater risk · Select a bar to review it.
        </p>
        <Trend records={records} selected={selected.id} choose={choose} />
        <div className="fields archive-select">
          <label>
            Selected assessment
            <select
              value={selected.id}
              onChange={(e) => choose(e.target.value)}
            >
              {options(records)}
            </select>
          </label>
          {earlier && (
            <label>
              Compare with
              <select
                value={earlier.id}
                onChange={(e) => setBaseline(e.target.value)}
              >
                {options(older)}
              </select>
            </label>
          )}
        </div>
        {!earlier && (
          <p className="dim">
            This is the first assessment. Select a later one to see changes.
          </p>
        )}
      </article>
      <article className="wide">
        <div className="line">
          <h2>
            {selected.score}/100 · {selected.level} · {selected.decision}
          </h2>
          <a
            className="primary pdf-link"
            href={url + "/" + selected.id + "/pdf"}
            download
          >
            <Download size={16} />
            Download saved PDF
          </a>
        </div>
        <p className="dim">
          Saved {timestamp(selected.created_at)} · Model {selected.version} ·{" "}
          {selected.id.slice(0, 10).toUpperCase()}
        </p>
        {!current.data
          ? current.status
          : earlier &&
            (previous.data ? (
              <Comparison after={current.data} before={previous.data} />
            ) : (
              previous.status
            ))}
      </article>
      {current.data && (
        <details className="guide archived-report" key={selected.id}>
          <summary>View saved report · {current.data.profile.name}</summary>
          <ReportPreview
            profile={current.data.profile}
            result={current.data.result}
            evidence={current.data.evidence}
            description={describe(current.data.profile)}
            savedAt={timestamp(selected.created_at)}
          />
        </details>
      )}
    </>
  );
}
