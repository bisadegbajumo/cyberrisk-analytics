import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { fromForm, saveBusiness, type Business } from "./profiles";

function Numeric({
  name,
  title,
  value,
  min = 0,
  currency = false,
}: {
  name: string;
  title: string;
  value?: number;
  min?: number;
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
        required
        min={min}
        max={Number.MAX_SAFE_INTEGER}
        step="1"
        defaultValue={value}
        onChange={(e) =>
          update(e.target.validity.valid ? e.target.valueAsNumber : undefined)
        }
      />
      <span className="invalid">Enter a valid number</span>
      {currency && amount !== undefined && (
        <span className="dim">£{amount.toLocaleString("en-GB")}</span>
      )}
    </label>
  );
}

type Props = {
  business?: Business;
  onSave: (business: Business) => void;
  cancel: () => void;
  dirty: () => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
};
export function ProfileForm({
  business,
  onSave,
  cancel,
  dirty,
  busy,
  setBusy,
}: Props) {
  const [error, showError] = useState("");
  const [insured, toggle] = useState(!!business?.coverage);
  const [holdings, update] = useState(
    () => business?.sensitive_data.map((item, id) => ({ ...item, id })) ?? [],
  );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (busy) return;
    const invalid = form.querySelector<HTMLInputElement>("input:invalid");
    if (invalid?.type === "number") {
      invalid.focus();
      return;
    }
    if (!form.reportValidity()) return;
    const draft = fromForm(new FormData(form));
    setBusy(true);
    showError("");
    try {
      onSave(await saveBusiness(draft, business?.reference));
    } catch (err) {
      showError(
        err instanceof Error ? err.message : "Unable to save this profile.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="profile" onChange={dirty} onSubmit={submit} noValidate>
      <fieldset disabled={busy}>
        <article>
          <div className="line">
            <h2>Business details</h2>
            <span className="dim">
              {business?.reference ?? "New synthetic business"}
            </span>
          </div>
          <div className="fields">
            <label>
              Company name
              <input
                name="name"
                required
                pattern=".*\S.*"
                maxLength={160}
                defaultValue={business?.name}
              />
            </label>
            <label>
              Industry
              <input
                name="industry"
                required
                pattern=".*\S.*"
                list="industries"
                maxLength={160}
                defaultValue={business?.industry}
              />
            </label>
            <datalist id="industries">
              {[
                "Manufacturing",
                "Healthcare",
                "Retail",
                "Financial services",
                "Technology",
                "Education",
                "Professional services",
                "Construction",
                "Transport",
              ].map((i) => (
                <option key={i}>{i}</option>
              ))}
            </datalist>
            <label>
              Country
              <input
                name="country"
                required
                pattern=".*\S.*"
                maxLength={160}
                defaultValue={business?.country}
              />
            </label>
            <Numeric
              name="employees"
              title="Employees"
              min={1}
              value={business?.employees}
            />
            <Numeric
              name="revenue"
              title="Annual revenue"
              currency
              value={business?.revenue}
            />
          </div>
        </article>
        <article className="wide">
          <div className="line">
            <h2>Sensitive data</h2>
            <button
              type="button"
              className="link"
              onClick={() => {
                dirty();
                update([
                  ...holdings,
                  { kind: "", records: 0, id: (holdings.at(-1)?.id ?? -1) + 1 },
                ]);
              }}
            >
              <Plus size={16} /> Add data type
            </button>
          </div>
          {!holdings.length && (
            <div className="dim">No data types recorded.</div>
          )}
          {holdings.map((item, index) => (
            <div className="holding" key={item.id}>
              <label>
                Data type
                <input
                  name="kind"
                  required
                  maxLength={160}
                  pattern=".*\S.*"
                  placeholder="e.g. Payment records"
                  defaultValue={item.kind}
                />
              </label>
              <Numeric
                name="records"
                title="Number of records"
                value={item.records}
              />
              <button
                type="button"
                aria-label={"Remove data type " + (index + 1)}
                onClick={() => {
                  dirty();
                  update(holdings.filter((h) => h.id !== item.id));
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
        </article>
        <article className="wide">
          <h2>Technology dependencies</h2>
          <div className="dim">
            Separate entries with commas. Include only services the business
            uses.
          </div>
          <div className="fields">
            <label>
              Cloud providers
              <input
                name="cloud_providers"
                placeholder="AWS, Microsoft Azure"
                defaultValue={business?.cloud_providers.join(", ")}
              />
            </label>
            <label>
              Critical software and services
              <input
                name="dependencies"
                placeholder="Microsoft 365, Shopify"
                defaultValue={business?.dependencies.join(", ")}
              />
            </label>
          </div>
        </article>
        <article className="wide">
          <h2>Incidents and insurance claims</h2>
          <div className="dim">
            Last three years · Only the first two incidents affect the demo
            score.
          </div>
          <div className="fields">
            <Numeric
              name="incidents"
              title="Cyber incidents"
              value={business?.incidents ?? 0}
            />
            <Numeric
              name="claims"
              title="Cyber insurance claims"
              value={business?.claims ?? 0}
            />
            <label>
              Incident details (optional)
              <textarea
                name="incident_notes"
                maxLength={2000}
                placeholder="Dates, impact and remediation"
                defaultValue={business?.incident_notes}
              />
            </label>
            <label>
              Claim details (optional)
              <textarea
                name="claim_notes"
                maxLength={2000}
                placeholder="Dates, amounts and outcomes"
                defaultValue={business?.claim_notes}
              />
            </label>
          </div>
        </article>
        <article className="wide">
          <div className="line">
            <h2>Existing cyber insurance</h2>
            <label>
              <input
                name="insured"
                type="checkbox"
                checked={insured}
                onChange={(e) => toggle(e.target.checked)}
              />{" "}
              Active cover
            </label>
          </div>
          <fieldset disabled={!insured} hidden={!insured}>
            <div className="fields">
              <Numeric
                title="Existing cover limit"
                name="limit"
                currency
                min={1}
                value={business?.coverage?.limit}
              />
              <Numeric
                title="Policy excess"
                name="excess"
                currency
                value={business?.coverage?.excess}
              />
            </div>
          </fieldset>
        </article>
        <div className="line save">
          {error ? (
            <span role="alert">{error}</span>
          ) : (
            <span className="dim">Synthetic data only · Saved locally</span>
          )}
          <div>
            <button type="button" onClick={cancel}>
              Cancel
            </button>
            <button className="primary">
              {busy ? "Saving…" : business ? "Save changes" : "Create business"}
            </button>
          </div>
        </div>
      </fieldset>
    </form>
  );
}
