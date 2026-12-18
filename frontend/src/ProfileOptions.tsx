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

export const providers = [
  "AWS",
  "Microsoft Azure",
  "Google Cloud",
  "Oracle Cloud",
  "IBM Cloud",
  "Cloudflare",
];
