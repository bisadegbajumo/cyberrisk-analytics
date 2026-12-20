"""Deterministic Stage 1C assessment. No database access or model fitting."""
from decimal import Decimal, ROUND_HALF_UP
from typing import Literal

from .rules import RULES, Rules, Stage
from .schemas import Input, Profile

# The five existing questions are proxies until the detailed questionnaire.
CONTROLS = {
    "mfa": ("Multi-factor authentication", "Extend MFA to all accounts and verify privileged access."),
    "backups": ("Immutable or offline backups", "Protect a recovery copy against alteration."),
    "recovery": ("Recovery testing", "Run a documented restoration test."),
    "training": ("Security training", "Schedule regular staff security training."),
    "endpoint": ("Endpoint protection", "Confirm protection on every endpoint."),
}


class Answers(Input):
    mfa: Stage = "Unknown"
    backups: Stage = "Unknown"
    recovery: Stage = "Unknown"
    training: Stage = "Unknown"
    endpoint: Stage = "Unknown"
    unresolved: Literal["Yes", "No", "Unknown"] = "Unknown"


def rounded(value: float, places: int = 0):
    result = Decimal(str(value)).quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP)
    return float(result) if places else int(result)


def band_for(score: int, rules: Rules) -> str:
    return next(name for name, ceiling in rules.bands.items() if score <= ceiling)


def decision_for(score: int, confirmed: int, referrals: list[str], rules: Rules):
    """An imputed unknown cannot, on its own, turn a referral into a decline."""
    policy = rules.appetite
    reasons = list(referrals)
    if confirmed >= policy.decline_from:
        return "Decline", [f"Confirmed inputs alone reach the decline threshold of {policy.decline_from}.", *reasons]
    if score >= policy.decline_from:
        reasons.append("The decline threshold depends on missing evidence. Verify before deciding.")
    elif score >= policy.refer_from:
        reasons.append(f"The score reaches the referral threshold of {policy.refer_from}.")
    if reasons:
        return "Refer", reasons
    return "Accept", [f"Score below {policy.refer_from} with no mandatory referral."]


def assess(profile: Profile, answers: Answers, rules: Rules = RULES) -> dict:
    missing, referrals, actions = [], [], {}
    values, confirmed, inherent = {}, {}, {}
    policy = rules.appetite
    unknown = rules.penalties["Unknown"]

    def record(key, value, explanation, *, floor=None, baseline=None):
        values[key] = (value, explanation)
        confirmed[key] = value if floor is None else floor
        inherent[key] = value if baseline is None else baseline

    rows = []
    for key, (name, action) in CONTROLS.items():
        stage = getattr(answers, key)
        value = rules.penalties[stage]
        rows.append(dict(key=key, name=name, answer=stage, value=value))
        record(key, value, f"{name} · {stage}", floor=0 if stage == "Unknown" else value,
               baseline=rules.penalties["Absent"])
        if stage == "Unknown":
            missing.append(f"Verify {name.lower()}.")
            if key in policy.critical_controls:
                referrals.append(f"Verify evidence for {name.lower()}.")
        elif value:
            actions[key] = action
        if stage in policy.mandatory_review.get(key, []):
            referrals.append(f"{name} · {stage}. {action}")
    if sum(row["answer"] == "Unknown" for row in rows) >= policy.unknown_count:
        referrals.append("Too many control answers are unknown.")

    count = profile.incidents
    record("incidents", 100 * min(count, rules.incident_cap) / rules.incident_cap,
           f"{count} incidents in three years")
    if count:
        actions["incidents"] = "Check remediation and evidence of incident closure."
        if answers.unresolved == "Unknown":
            missing.append("Confirm whether any incident remains unresolved.")
        if policy.unresolved_incident and answers.unresolved != "No":
            referrals.append("Incident closure is unconfirmed." if answers.unresolved == "Unknown"
                             else "An incident remains unresolved.")

    if profile.sensitive_data:
        total = sum(item.records for item in profile.sensitive_data)
        record("records", 100 * min(total, rules.record_cap) / rules.record_cap,
               f"{total:,} declared records across data types")
    else:
        missing.append("Confirm sensitive record counts, including explicit zeroes.")
        record("records", unknown, "Record volume unknown", floor=0)

    exposure = profile.exposure
    if exposure and exposure.dependent_revenue_pct is not None:
        pct = exposure.dependent_revenue_pct
        record("interruption", pct, f"{pct:g}% of revenue depends on critical services")
        if pct:
            actions["interruption"] = "Test continuity arrangements for revenue-generating services."
    else:
        missing.append("Establish the share of revenue dependent on critical services.")
        record("interruption", unknown, "Revenue dependence unknown", floor=0)

    if exposure and exposure.rto_hours is not None and exposure.downtime_hours is not None:
        gap = exposure.rto_hours > exposure.downtime_hours
        record("recovery_gap", 100 if gap else 0,
               f"Recovery target {exposure.rto_hours:g} h vs tolerance {exposure.downtime_hours:g} h")
        if gap:
            actions["recovery_gap"] = "Bring the recovery target within tolerable downtime."
            if policy.recovery_gap:
                referrals.append("Recovery target exceeds downtime tolerance.")
    else:
        missing.append("Confirm both recovery time and maximum tolerable downtime.")
        record("recovery_gap", unknown, "Recovery gap unknown", floor=0)

    # Use the largest dependency risk, not an average diluted by adding low-risk vendors.
    risks, floors, baselines = [], [], []
    for service in exposure.services if exposure else []:
        name = service.name + (f" ({service.region})" if service.region else "")
        strength = rules.service_criticality.get(service.criticality, unknown)
        alternative = {"Yes": "Implemented", "No": "Absent", "Unknown": "Unknown"}[service.alternative]
        failover = {"Tested": "Implemented", "Partially tested": "Partial",
                    "Untested": "Absent", "Unknown": "Unknown"}[service.failover]
        stages = [alternative, failover]
        if "Unknown" in [service.criticality, *stages]:
            missing.append(f"Verify {name} criticality, alternatives and failover evidence.")
        if policy.critical_dependency_without_alternative and service.criticality == "Critical" and service.alternative == "No":
            referrals.append(f"{name} is critical and has no alternative provider.")
        risk = strength * sum(rules.penalties[s] for s in stages) / 200
        floor = strength * sum(rules.penalties[s] for s in stages if s != "Unknown") / 200
        floors.append(0 if service.criticality == "Unknown" else floor)
        baselines.append(strength)
        risks.append((risk, f"{name} · {service.criticality} criticality, alternative {service.alternative}, failover {service.failover}"))
    if risks:
        risk, explanation = max(risks)
        record("services", risk, explanation, floor=max(floors), baseline=max(baselines))
        if risk:
            actions["services"] = "Verify fallback arrangements and test switching critical services."
    else:
        missing.append("Confirm the technology dependency inventory.")
        record("services", unknown, "Dependency inventory unknown", floor=0)

    def category_score(weights, inputs):
        return sum(weight * inputs[key] for key, weight in weights.items()) / 100

    def indicator(inputs, axis):
        return sum(getattr(c, axis) * category_score(c.inputs, inputs)
                   for c in rules.categories.values()) / 100

    def overall(inputs):
        return rounded((indicator(inputs, "frequency") + indicator(inputs, "severity")) / 2)

    current = {key: pair[0] for key, pair in values.items()}
    factors, drivers = [], []
    for name, category in rules.categories.items():
        weight = (category.frequency + category.severity) / 2
        raw = category_score(category.inputs, current)
        factors.append(dict(name=name, score=rounded(raw), maximum=weight,
                            value=rounded(raw * weight / 100, 2)))
        for key, share in category.inputs.items():
            value, explanation = values[key]
            drivers.append(dict(key=key, category=name, explanation=explanation,
                                points=rounded(value * share * weight / 10000, 2)))
    drivers.sort(key=lambda d: -d["points"])
    score = overall(current)
    decision, reasons = decision_for(score, overall(confirmed), referrals, rules)
    return dict(
        version=rules.version, score=score, level=band_for(score, rules), bands=rules.bands,
        decision=decision, reasons=reasons, missing=missing, drivers=drivers,
        actions=[actions[d["key"]] for d in drivers if d["key"] in actions],
        frequency=rounded(indicator(current, "frequency")),
        severity=rounded(indicator(current, "severity")), inherent=overall(inherent),
        factors=sorted(factors, key=lambda f: -f["value"]), rows=rows,
        stages=list(rules.penalties), refer_from=policy.refer_from, decline_from=policy.decline_from,
    )
