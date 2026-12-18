import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { listBusinesses, type Business } from "./profiles";
import { Workspace } from "./Workspace";
import "./style.css";

function App() {
  const [businesses, setBusinesses] = useState<Business[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    listBusinesses()
      .then(setBusinesses)
      .catch(() => setFailed(true));
  }, []);
  if (failed)
    return (
      <article role="alert">
        Cannot load profiles. Check the API and database migration.{" "}
        <button className="primary" onClick={() => location.reload()}>
          Retry
        </button>
      </article>
    );
  return businesses ? (
    <Workspace initial={businesses} />
  ) : (
    <article role="status">Loading businesses…</article>
  );
}
createRoot(document.getElementById("cyberdesk")!).render(<App />);
