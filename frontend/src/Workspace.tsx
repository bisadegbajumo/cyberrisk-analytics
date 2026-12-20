import { BusinessPicker } from "./BusinessPicker";
import { useState, useEffect } from "react";

import {
  Building2,
  FileText,
  History,
  LayoutDashboard,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { initialAnswers, useAssessment, type Answers } from "./assessment";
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
export function Workspace({ initial }: { initial: Business | null }) {
  const [profile, setProfile] = useState(initial);
  const selectedReference = profile?.reference ?? "";
  const [page, setPage] = useState<Page>(
    profile ? "Dashboard" : "Business profile",
  );
  const [creating, setCreating] = useState(!profile);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [answersByBusiness, setAnswersByBusiness] = useState<
    Record<string, Answers>
  >({});
  const answers =
    answersByBusiness[selectedReference] ?? initialAnswers(selectedReference);
  const { result, failed, retry } = useAssessment(profile, answers);
  function setAnswers(values: Answers) {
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
  function selectBusiness(record: Business) {
    setProfile(record);
    setCreating(false);
    history.replaceState(null, "", "#" + record.reference);
  }
  function onSave(record: Business) {
    selectBusiness(record);
    setDirty(false);
    setSaved(true);
    setPage("Dashboard");
    window.scrollTo(0, 0);
  }
  // Changing the key resets uncontrolled fields when switching businesses.
  const editor = (
    <ProfileForm
      key={creating ? "new" : selectedReference}
      business={creating ? undefined : (profile ?? undefined)}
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
          <BusinessPicker
            current={creating ? null : profile}
            disabled={busy}
            select={(record) => {
              if (!creating && selectedReference === record.reference) return;
              if (canLeave()) selectBusiness(record);
            }}
          />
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
        {!result &&
          page !== "Business profile" &&
          page !== "Assessment history" &&
          (failed ? (
            <article role="alert">
              Assessment unavailable. Check the local API.{" "}
              <button onClick={retry}>Retry</button>
            </article>
          ) : (
            <p role="status">Calculating assessment…</p>
          ))}
        {result && page === "Dashboard" && (
          <Dashboard result={result} review={() => go("Security controls")} />
        )}
        {page === "Business profile" && editor}
        {result && page === "Security controls" && (
          <SecurityControls
            result={result}
            incidents={profile.incidents}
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
        {result && page === "Report preview" && (
          <ReportPreview
            profile={profile}
            result={result}
            description={description}
          />
        )}
        <footer className="dim">
          Illustrative preview · Control answers reset on refresh · No offer of
          cover
        </footer>
      </main>
    </div>
  );
}
