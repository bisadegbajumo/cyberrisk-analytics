import { useState } from "react";
export function Numeric({
  name,
  title,
  value,
  min = 0,
  optional = false,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  hint,
  currency = false,
}: {
  name: string;
  title: string;
  value?: number;
  min?: number;
  optional?: boolean;
  max?: number;
  step?: number | "any";
  hint?: string;
  currency?: boolean;
}) {
  const [amount, update] = useState(value);
  return (
    <label>
      {title}
      {currency ? " (£)" : ""}
      <input
        aria-label={title}
        type="number"
        name={name}
        required={!optional}
        min={min}
        max={max}
        step={step}
        defaultValue={value}
        onChange={(e) =>
          update(
            e.target.validity.valid && e.target.value !== ""
              ? e.target.valueAsNumber
              : undefined,
          )
        }
      />

      <span className="invalid">Enter a valid number</span>
      {currency && amount !== undefined && (
        <span className="dim">£{amount.toLocaleString("en-GB")}</span>
      )}
      {hint && <div className="dim">{hint}</div>}
    </label>
  );
}
