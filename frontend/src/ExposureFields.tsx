import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  alternatives,
  criticalities,
  failoverStates,
  newService,
  roles,
  type Exposure,
  type Service,
} from "./exposure";
import { providers } from "./ProfileOptions";
import { Numeric } from "./Numeric";

type Props = {
  services: Service[];
  change: (services: Service[]) => void;
  initial?: Exposure | null;
};

function Choice<T extends string>({
  label,
  value,
  options,
  change,
}: {
  label: string;
  value: T;
  options: readonly T[];
  change: (value: T) => void;
}) {
  return (
    <label>
      {label}
      <select
        value={value}
        onChange={(e) => change(options[e.target.selectedIndex])}
      >
        {options.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    </label>
  );
}

export function ExposureFields({ services, change, initial }: Props) {
  const [role, setRole] = useState<Service["role"]>("Cloud");
  function edit(index: number, patch: Partial<Service>) {
    change(
      services.map((item, i) =>
        i === index
          ? { ...item, ...patch }
          : patch.primary
            ? { ...item, primary: false }
            : item,
      ),
    );
  }
  return (
    <>
      <article className="wide">
        <div className="line">
          <h2>Technology dependencies</h2>
          <span className="tag">{services.length} recorded</span>
        </div>
        <p className="dim">
          Record each confirmed service separately. Select the main cloud
          deployment only if known.
        </p>
        {services.map((service, i) => (
          <fieldset className="service" key={i}>
            <legend>
              {service.name.trim() || "New service"}
              {service.primary ? " · Primary cloud" : ""}
            </legend>
            <div className="fields">
              <Choice
                label="Service type"
                options={roles}
                value={service.role}
                change={(role) =>
                  edit(
                    i,
                    role === "Cloud"
                      ? { role }
                      : { role, primary: false, region: null },
                  )
                }
              />
              {service.role === "Cloud" && (
                <label>
                  Cloud provider
                  <select
                    value={providers.includes(service.name) ? service.name : ""}
                    onChange={(event) => edit(i, { name: event.target.value })}
                  >
                    <option value="">Other or custom provider</option>
                    {providers.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </label>
              )}
              {(service.role !== "Cloud" ||
                !providers.includes(service.name)) && (
                <label>
                  Provider or application
                  <input
                    required
                    maxLength={160}
                    pattern=".*\S.*"
                    value={service.name}
                    onChange={(e) => edit(i, { name: e.target.value })}
                  />
                </label>
              )}
              {service.role === "Cloud" && (
                <label>
                  Cloud region
                  <input
                    placeholder="e.g. UK South"
                    value={service.region ?? ""}
                    maxLength={160}
                    onChange={(e) => edit(i, { region: e.target.value })}
                  />
                </label>
              )}
              <Choice
                label="Dependency criticality"
                options={criticalities}
                value={service.criticality}
                change={(criticality) => edit(i, { criticality })}
              />
              <Choice
                label="Alternative provider available"
                options={alternatives}
                value={service.alternative}
                change={(alternative) => edit(i, { alternative })}
              />
              <Choice
                label="Failover testing"
                options={failoverStates}
                value={service.failover}
                change={(failover) => edit(i, { failover })}
              />
            </div>
            <div className="line">
              {service.role === "Cloud" && (
                <label>
                  <input
                    type="checkbox"
                    checked={service.primary}
                    onChange={(e) => edit(i, { primary: e.target.checked })}
                  />{" "}
                  Primary cloud
                </label>
              )}
              <button
                type="button"
                className="remove-service"
                aria-label={"Remove service " + (i + 1)}
                onClick={() => change(services.filter((_, n) => n !== i))}
              >
                <Trash2 size={15} /> Remove
              </button>
            </div>
          </fieldset>
        ))}
        <div className="service-add">
          <Choice
            label="New service type"
            options={roles}
            value={role}
            change={setRole}
          />
          <button
            type="button"
            className="link"
            onClick={() => change([...services, newService(role)])}
          >
            <Plus size={16} /> Add service
          </button>
        </div>
      </article>
      <article className="wide">
        <h2>Business interruption and recovery</h2>
        <p className="dim">
          Use hours, including fractions. Leave unknown figures blank.
        </p>
        <div className="fields">
          <Numeric
            optional
            step="any"
            title="Recovery time objective (hours)"
            name="rto_hours"
            value={initial?.rto_hours ?? undefined}
            hint="Target time to restore operations."
          />
          <Numeric
            optional
            step="any"
            title="Recovery point objective (hours)"
            name="rpo_hours"
            value={initial?.rpo_hours ?? undefined}
            hint="Maximum acceptable data loss measured in time."
          />
          <Numeric
            optional
            step="any"
            title="Maximum tolerable downtime (hours)"
            name="downtime_hours"
            value={initial?.downtime_hours ?? undefined}
            hint="Longest interruption the business can tolerate."
          />
        </div>
      </article>
      <article className="wide">
        <h2>Financial exposure</h2>
        <p className="dim">
          Optional estimates for an outage of critical services. Leave unknown
          amounts blank.
        </p>
        <div className="fields">
          <Numeric
            optional
            step="any"
            max={100}
            title="Revenue dependent on critical services (%)"
            name="dependent_revenue_pct"
            value={initial?.dependent_revenue_pct ?? undefined}
          />
          <Numeric
            optional
            title="Extra operating costs per day"
            currency
            name="daily_extra_cost"
            value={initial?.daily_extra_cost ?? undefined}
          />
          <Numeric
            optional
            min={1}
            title="Requested cover limit"
            currency
            name="requested_limit"
            value={initial?.requested_limit ?? undefined}
            hint="Separate from existing insurance."
          />
        </div>
      </article>
    </>
  );
}
