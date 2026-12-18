import { useState } from "react";
import { countries } from "./countries";

const industries = [
  "Agriculture",
  "Arts and entertainment",
  "Construction",
  "Education",
  "Energy and utilities",
  "Financial services",
  "Government",
  "Healthcare",
  "Hospitality",
  "Insurance",
  "Legal services",
  "Logistics",
  "Manufacturing",
  "Media",
  "Mining",
  "Non-profit",
  "Professional services",
  "Real estate",
  "Retail",
  "Technology",
  "Telecommunications",
  "Transport",
  "Wholesale",
  "Other",
];
const dataTypes = [
  "Customer contacts",
  "Customer records",
  "Employee records",
  "Financial records",
  "Government identifiers",
  "Health records",
  "Intellectual property",
  "Login credentials",
  "Payment records",
  "Other",
];
const options = { industry: industries, country: countries, kind: dataTypes };

export function ProfileSelect({
  name,
  label,
  value = "",
}: {
  name: keyof typeof options;
  label: string;
  value?: string;
}) {
  const choices = options[name];
  return (
    <label>
      {label}
      <select name={name} required defaultValue={value}>
        <option value="" disabled>
          Choose {label.toLowerCase()}
        </option>
        {value && !choices.includes(value) && <option>{value}</option>}
        {choices.map((choice) => (
          <option key={choice}>{choice}</option>
        ))}
      </select>
    </label>
  );
}

const providers = [
  "AWS",
  "Microsoft Azure",
  "Google Cloud",
  "Oracle Cloud",
  "IBM Cloud",
  "Cloudflare",
];
export function CloudProviders({
  initial = [],
  dirty,
}: {
  initial?: string[];
  dirty: () => void;
}) {
  const [selected, setSelected] = useState(initial);
  const [custom, setCustom] = useState("");
  function add(value: string) {
    const provider = value.trim();
    if (!provider || provider.includes(",")) return;
    if (!selected.some((item) => item.toLowerCase() === provider.toLowerCase()))
      setSelected([...selected, provider]);
  }
  return (
    <div className="providers">
      <label>
        Cloud providers
        <select value="" onChange={(e) => add(e.target.value)}>
          <option value="" disabled>
            Add provider
          </option>
          {providers
            .filter((p) => !selected.includes(p))
            .map((p) => (
              <option key={p}>{p}</option>
            ))}
        </select>
      </label>
      <div className="chips">
        {selected.map((item) => (
          <button
            type="button"
            key={item}
            aria-label={"Remove " + item}
            onClick={() => {
              dirty();
              setSelected(selected.filter((p) => p !== item));
            }}
          >
            {item} ×
          </button>
        ))}
      </div>
      <input
        type="hidden"
        name="cloud_providers"
        value={[...selected, custom].join(", ")}
      />
      <input
        aria-label="Other cloud providers"
        placeholder="Other providers, comma-separated"
        value={custom}
        onChange={(e) => setCustom(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (!custom.includes(",")) {
              add(custom);
              setCustom("");
            }
          }
        }}
      />
    </div>
  );
}
