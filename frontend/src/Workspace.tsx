import { useState, useEffect } from "react";

import {
  Building2,
  FileText,
  History,
  LayoutDashboard,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { defaults, preview } from "./demo";
import { type Business } from "./profiles";
import { ProfileForm } from "./ProfileForm";
import { Dashboard } from "./Dashboard";
import { SecurityControls } from "./SecurityControls";
import { ReportPreview } from "./ReportPreview";
import { money } from "./format";

const pages = {
  Dashboard: LayoutDashboard,
  "Business profile": Building2,
  "Security controls": ShieldCheck,
  "Assessment history": History,
  "Report preview": FileText,
};
type Page = keyof typeof pages;
export function Workspace({ initial }: { initial: Business[] }) {
  const [businesses, setBusinesses] = useState(initial);
  const [selectedReference, setSelectedReference] = useState(
    () =>
      initial.find((b) => b.reference === location.hash.slice(1))?.reference ??
      initial[0]?.reference,
  );
  const profile = businesses.find((b) => b.reference === selectedReference);
  const [page, setPage] = useState<Page>(
    profile ? "Dashboard" : "Business profile",
  );
  const [creating, setCreating] = useState(!profile);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [answersByBusiness, setAnswersByBusiness] = useState<
    Record<string, number[]>
  >({});
  const answers = answersByBusiness[selectedReference] ?? defaults;
  function setAnswers(values: number[]) {
    setAnswersByBusiness({ ...answersByBusiness, [selectedReference]: values });
  }
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function canLeave() {
    if (busy || (dirty && !window.confirm("Discard unsaved profile edits?")))
      return false;
    setDirty(false);
    setSaved(false);
    return true;
  }
  function go(target: Page) {
    if (target === page || !canLeave()) return;
    setCreating(false);
    setPage(target);
  }
  function selectBusiness(reference: string) {
    setSelectedReference(reference);
    setCreating(false);
    history.replaceState(null, "", "#" + reference);
  }
  function onSave(record: Business) {
    setBusinesses(
      [
        ...businesses.filter((b) => b.reference !== record.reference),
        record,
      ].sort((a, b) => a.name.localeCompare(b.name)),
    );
    selectBusiness(record.reference);
    setDirty(false);
    setSaved(true);
    setPage("Dashboard");
    window.scrollTo(0, 0);
  }
  // Changing the key resets uncontrolled fields when switching businesses.
  const editor = (
    <ProfileForm
      key={creating ? "new" : selectedReference}
      business={creating ? undefined : profile}
      busy={busy}
      setBusy={setBusy}
      dirty={() => setDirty(true)}
      onSave={onSave}
      cancel={() => go("Dashboard")}
    />
  );
  if (!profile)
    return (
      <main>
        <h1>New business</h1>
        {editor}
      </main>
    );
  const result = preview(answers, profile.incidents);
  const description = [
    profile.industry,
    profile.country,
    money(profile.revenue) + " revenue",
    profile.employees + " employees",
  ].join("　·　");
  const action = (target: Page, label: string) => (
    <button className="primary" onClick={() => go(target)}>
      {label}
      <ArrowRight size={16} />
    </button>
  );
  return (
    <div className="shell">
      <aside aria-label="Underwriting navigation">
        <div className="brand">
          <ShieldCheck size={35} color="#29583f" />
          <div>
            CyberRisk<small>Analytics</small>
          </div>
        </div>
        <div className="cap">Underwriting</div>
        {(Object.keys(pages) as Page[]).map((name) => {
          const Icon = pages[name];
          return (
            <button
              key={name}
              aria-current={page === name ? "page" : undefined}
              onClick={() => go(name)}
            >
              <Icon size={17} />
              {name}
            </button>
          );
        })}
        <div className="user">
          <span>AM</span>
          <div>
            Alex Morgan<div className="dim">Demo underwriter</div>
          </div>
        </div>
      </aside>
      <main>
        <header className="line">
          <select
            aria-label="Select business"
            disabled={busy}
            value={creating ? "" : selectedReference}
            onChange={(e) => {
              if (canLeave()) selectBusiness(e.target.value);
            }}
          >
            {creating && (
              <option disabled value="">
                New business
              </option>
            )}
            {businesses.map((b) => (
              <option value={b.reference} key={b.reference}>
                {b.name} · {b.reference}
              </option>
            ))}
          </select>
          <div className="line">
            <span className="tag">Synthetic data</span>
            <button
              className="link"
              disabled={creating || busy}
              onClick={() => {
                if (canLeave()) {
                  setCreating(true);
                  setPage("Business profile");
                }
              }}
            >
              + New business
            </button>
          </div>
        </header>
        {saved && (
          <div className="summary" role="status">
            Saved {profile.name} locally.
          </div>
        )}
        <div className="line heading">
          <div>
            <h1>
              {page === "Dashboard"
                ? profile.name
                : creating
                  ? "New business"
                  : page}
            </h1>
            <div className="dim">
              {page === "Dashboard"
                ? description
                : creating
                  ? "Enter a synthetic company profile"
                  : profile.name}
            </div>
          </div>
          {page === "Dashboard"
            ? action("Report preview", "View report")
            : page === "Business profile"
              ? null
              : action("Dashboard", "Dashboard")}
        </div>
        {page === "Dashboard" && (
          <Dashboard result={result} review={() => go("Security controls")} />
        )}
        {page === "Business profile" && editor}
        {page === "Security controls" && (
          <SecurityControls
            result={result}
            answers={answers}
            onChange={setAnswers}
          />
        )}
        {page === "Assessment history" && (
          <article>
            <h2>No saved assessments</h2>
            <p>
              This assessment is an unsaved draft. Assessment history will be
              available in Stage 1F.
            </p>
          </article>
        )}
        {page === "Report preview" && (
          <ReportPreview
            profile={profile}
            result={result}
            description={description}
          />
        )}
        <footer className="dim">
          Illustrative preview · Sample controls reset on refresh · No offer of
          cover
        </footer>
      </main>
    </div>
  );
}
