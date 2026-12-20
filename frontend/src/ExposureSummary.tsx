import { servicesFor, reviewPoints } from "./exposure";
import { money } from "./format";
import type { Business } from "./profiles";

export function ExposureSummary({ profile }: { profile: Business }) {
  const exposure = profile.exposure;
  const services = servicesFor(profile);
  const reviews = exposure ? reviewPoints(exposure) : [];
  const hours = (value?: number | null) =>
    value == null ? "Unknown" : value + " h";
  const pounds = (value?: number | null) =>
    value == null ? "Unknown" : money(value);
  return (
    <>
      <h2>Technology dependencies</h2>
      {!services.length && <p>No services recorded.</p>}
      {services.map((service, i) => (
        <div className="row" key={i}>
          <div className="line">
            <b>{service.name}</b>
            <span>
              {[
                service.primary ? "Primary cloud" : service.role,
                service.region,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
          <div className="dim">
            Criticality · {service.criticality}　 Alternative ·{" "}
            {service.alternative}　 Failover · {service.failover}
          </div>
        </div>
      ))}
      <h2>Recovery and financial exposure</h2>
      {exposure ? (
        <>
          {[
            ["Recovery time objective", hours(exposure.rto_hours)],
            ["Recovery point objective", hours(exposure.rpo_hours)],
            ["Maximum tolerable downtime", hours(exposure.downtime_hours)],
            [
              "Revenue dependent on critical services",
              exposure.dependent_revenue_pct == null
                ? "Unknown"
                : exposure.dependent_revenue_pct + "%",
            ],
            [
              "Extra operating costs per day",
              pounds(exposure.daily_extra_cost),
            ],
            ["Requested cover limit", pounds(exposure.requested_limit)],
          ].map(([label, value]) => (
            <div className="row line" key={label}>
              {label}
              <b>{value}</b>
            </div>
          ))}
        </>
      ) : (
        <p>Recovery and financial estimates have not been recorded.</p>
      )}
      {reviews.length > 0 && (
        <>
          <h2>Points to review</h2>
          <ul>
            {reviews.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </>
      )}
      <p className="dim">
        The model uses service dependencies, revenue reliance and recovery gaps.
        Monetary amounts are for review only.
      </p>
    </>
  );
}
