import { useEffect, useRef, useState } from "react";
import { Search, ChevronDown, Check } from "lucide-react";
import {
  getBusiness,
  searchBusinesses,
  type Business,
  type SearchPage,
} from "./profiles";

type Props = {
  current: Business | null;
  disabled: boolean;
  select: (business: Business) => void;
};

export function BusinessPicker({ current, disabled, select }: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  return (
    <div
      className="picker"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <button
        type="button"
        className="pick-trigger"
        ref={trigger}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        <Search size={16} />
        <span>
          {current ? current.name + " · " + current.reference : "New business"}
        </span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <SearchMenu
          current={current}
          select={(record) => {
            close();
            select(record);
          }}
        />
      )}
    </div>
  );
}

function SearchMenu({ current, select }: Omit<Props, "disabled">) {
  const [query, setQuery] = useState("");
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<SearchPage>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          const result = await searchBusinesses(
            query,
            offset,
            controller.signal,
          );
          if (!controller.signal.aborted) setPage(result);
        } catch {
          if (!controller.signal.aborted)
            setError("Search unavailable. Try again.");
        }
      },
      query ? 160 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, offset]);
  function search(text: string, start: number) {
    input.current?.focus();
    setPage(undefined);
    setError("");
    setQuery(text);
    setOffset(start);
  }
  async function choose(reference: string) {
    if (loading) return;
    setLoading(true);
    try {
      const record = await getBusiness(reference);
      if (!record) throw Error();
      if (menu.current) select(record);
    } catch {
      setError("Could not load this business. Please retry.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div
      ref={menu}
      className="pick-menu"
      onMouseDown={(e) => {
        // Keep focus inside the picker on browsers that blur inputs before button clicks.
        if (e.target instanceof Element && e.target.closest("button"))
          e.preventDefault();
      }}
      onKeyDown={(e) => {
        if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
        e.preventDefault();
        const targets = Array.from(
          e.currentTarget.querySelectorAll<HTMLElement>("input,button"),
        );
        const index = targets.indexOf(e.target as HTMLElement);
        targets[
          (index + (e.key === "ArrowDown" ? 1 : -1) + targets.length) %
            targets.length
        ].focus();
      }}
    >
      <input
        ref={input}
        autoFocus
        readOnly={loading}
        type="search"
        maxLength={160}
        aria-label="Search businesses"
        placeholder="Search by name or reference"
        value={query}
        onChange={(e) => search(e.target.value, 0)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && page?.items.length)
            choose(page.items[0].reference);
        }}
      />
      {error && <div role="alert">{error}</div>}
      {!error && (!page || !page.items.length) && (
        <div role="status">
          {page ? "No matching businesses" : "Searching…"}
        </div>
      )}
      <div className="pick-results">
        {page?.items.map((item) => (
          <button
            type="button"
            key={item.reference}
            aria-current={item.reference === current?.reference}
            onClick={() => choose(item.reference)}
          >
            <span>
              {item.name}
              <small>{item.reference}</small>
            </span>
            {item.reference === current?.reference && <Check size={16} />}
          </button>
        ))}
      </div>
      {page && (offset > 0 || page.has_more) && (
        <div className="line">
          {offset > 0 && (
            <button onClick={() => search(query, Math.max(0, offset - 20))}>
              Previous
            </button>
          )}
          {page.has_more && (
            <button onClick={() => search(query, offset + page.items.length)}>
              Next
            </button>
          )}
        </div>
      )}
    </div>
  );
}
