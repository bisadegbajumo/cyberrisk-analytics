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
import { useQuestionnaire } from "./useQuestionnaire";
import { useAssessment } from "./assessment";
import { type Business } from "./profiles";
import { ProfileForm } from "./ProfileForm";
import { Dashboard } from "./Dashboard";
import { SecurityControls } from "./SecurityControls";
import { ReportPreview } from "./ReportPreview";
import { AssessmentHistory } from "./AssessmentHistory";
import { ReportActions } from "./ReportActions";
import { describe } from "./format";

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
  const questionnaire = useQuestionnaire(selectedReference);
  const { draft, status } = questionnaire;
  const { result, form, failed, retry } = useAssessment(
    profile,
    draft?.answers,
  );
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
    window.scrollTo(0, 0);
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

  const description = describe(profile);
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
          !(form && page === "Security controls") &&
          page !== "Business profile" &&
          page !== "Assessment history" &&
          (failed || questionnaire.failed ? (
            <article role="alert">
              Assessment unavailable. Check the local API.{" "}
              <button
                onClick={questionnaire.failed ? questionnaire.retry : retry}
              >
                Retry
              </button>
            </article>
          ) : (
            <p role="status">Calculating assessment…</p>
          ))}
        {result && draft && page === "Dashboard" && (
          <Dashboard
            key={selectedReference}
            result={result}
            profile={profile}
            answers={draft.answers}
            review={() => go("Security controls")}
            editProfile={() => go("Business profile")}
          />
        )}
        {page === "Business profile" && editor}
        {form && draft && page === "Security controls" && (
          <SecurityControls
            key={selectedReference}
            result={form}
            pending={!result}
            status={status}
            save={questionnaire.save}
            evidence={draft.evidence}
            onEvidence={(evidence) => questionnaire.edit({ evidence })}
            incidents={profile.incidents}
            answers={draft.answers}
            onChange={(answers) => questionnaire.edit({ answers })}
          />
        )}
        {page === "Assessment history" && (
          <AssessmentHistory
            key={selectedReference}
            reference={selectedReference}
            openPreview={() => go("Report preview")}
          />
        )}
        {result && draft && page === "Report preview" && (
          <>
            <ReportActions
              key={selectedReference}
              review={{ profile, ...draft, version: result.version }}
              busy={busy}
              setBusy={setBusy}
              onSaved={() => {
                setPage("Assessment history");
                window.scrollTo(0, 0);
              }}
            />
            <ReportPreview
              profile={profile}
              result={result}
              description={description}
              evidence={draft.evidence}
            />
          </>
        )}
        <footer className="dim">
          Illustrative preview ·{" "}
          {status === "saved"
            ? "Questionnaire saved"
            : "Save your draft in Security controls to keep changes"}{" "}
          · No offer of cover
        </footer>
      </main>
    </div>
  );
}
