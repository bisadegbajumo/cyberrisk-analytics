import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { initialBusiness, type Business } from "./profiles";
import { Workspace } from "./Workspace";
import "./style.css";

function App() {
  const [business, setBusiness] = useState<Business | null>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    initialBusiness()
      .then(setBusiness)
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
  return business !== undefined ? (
    <Workspace initial={business} />
  ) : (
    <article role="status">Loading businesses…</article>
  );
}
createRoot(document.getElementById("cyberdesk")!).render(<App />);
