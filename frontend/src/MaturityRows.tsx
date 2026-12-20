import { useState } from "react";
import { Info } from "lucide-react";
import type { groupControls } from "./assessment";

export function MaturityRows({
  groups,
}: {
  groups: ReturnType<typeof groupControls>;
}) {
  const [hover, setHover] = useState("");
  const [pinned, setPinned] = useState("");
  const active = hover || pinned;
  return (
    <div
      className="maturity"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setHover("");
          setPinned("");
        }
      }}
    >
      {Object.entries(groups).map(([stage, controls]) => (
        <div
          key={stage}
          className="stage"
          onMouseEnter={() => setHover(stage)}
          onMouseLeave={() => setHover("")}
        >
          <button
            type="button"
            aria-expanded={stage === active}
            aria-controls={"stage-" + stage}
            onBlur={() => setPinned("")}
            onClick={() => {
              setHover("");
              setPinned(pinned === stage ? "" : stage);
            }}
          >
            {stage}
            <Info size={14} />
            <b>{controls.length}</b>
          </button>
          <div
            className="stage-info"
            id={"stage-" + stage}
            hidden={stage !== active}
          >
            <b>
              {stage} · {controls.length}
            </b>
            {controls.length === 0 ? (
              <div>No controls in this stage.</div>
            ) : (
              controls.map((control) => (
                <div key={control.name}>
                  <span>{control.name}</span>
                  <strong>{control.answer}</strong>
                </div>
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
