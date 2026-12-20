from itertools import product

import pytest
from pydantic import ValidationError

from app.assessment import Answers, assess, band_for, decision_for
from app.rules import RULES, Rules
from app.schemas import Exposure, Profile, Service

GOOD = Answers(mfa="Implemented", endpoint="Implemented", backups="Implemented",
               recovery="Implemented", training="Implemented", unresolved="No")


def company(**changes):
    fields = dict(name="Synthetic", country="Ireland", industry="Retail", employees=10,
                  revenue=1000000, incidents=0, claims=0,
                  sensitive_data=[dict(kind="Staff", records=0)],
                  exposure=dict(dependent_revenue_pct=0, downtime_hours=8, rto_hours=4,
                                services=[dict(role="Cloud", name="Example", criticality="Low",
                                               alternative="Yes", failover="Tested")]))
    return Profile(**(fields | changes))


def test_minimum_and_override():
    result = assess(company(), GOOD)
    assert result["score"] == 0
    assert result["decision"] == "Accept"
    assert not result["missing"]
    absent = assess(company(), GOOD.model_copy(update={"mfa": "Absent"}))
    assert (absent["frequency"], absent["severity"], absent["score"]) == (30, 10, 20)
    assert absent["decision"] == "Refer"
    assert absent["inherent"] == result["inherent"]


def test_maximum_and_decline():
    profile = company(incidents=10, sensitive_data=[dict(kind="Customers", records=200000)],
                      exposure=dict(dependent_revenue_pct=100, downtime_hours=4, rto_hours=5,
                                    services=[dict(role="Cloud", name="X", criticality="Critical",
                                                   alternative="No", failover="Untested")]))
    result = assess(profile, Answers(**{key: "Absent" for key in GOOD.model_dump(exclude={"unresolved"})}))
    assert result["decision"] == "Decline"
    assert result["score"] == result["frequency"] == result["severity"] == 100
    unknown = assess(profile, Answers())
    assert unknown["score"] >= 81
    assert unknown["decision"] == "Refer"
    assert unknown["missing"]


def test_northbridge_calculation_and_improvement():
    profile = company(incidents=1, exposure=None, sensitive_data=[dict(kind="Staff", records=75)])
    answers = Answers(mfa="Partial", recovery="Partial", training="Partial",
                      backups="Absent", endpoint="Implemented")
    result = assess(profile, answers)
    assert [result[k] for k in ("frequency", "severity", "score", "inherent")] == [35, 56, 46, 82]
    assert sum(f["maximum"] for f in result["factors"]) == 100
    assert sum(d["points"] for d in result["drivers"]) == pytest.approx(45.75, abs=0.01)
    improved = assess(profile, answers.model_copy(update={"mfa": "Implemented"}))
    assert improved["score"] == 36
    assert improved["decision"] == "Refer"
    assert any("backups" in r for r in improved["reasons"])


def test_every_control_combination_is_bounded_and_monotone():
    profile = company(incidents=1)
    fields = list(GOOD.model_dump(exclude={"unresolved"}))
    stages = ["Implemented", "Partial", "Unknown", "Absent"]
    scores = {}
    for indexes in product(range(4), repeat=len(fields)):
        answers = Answers(**{k: stages[i] for k, i in zip(fields, indexes)})
        result = assess(profile, answers)
        scores[indexes] = result["score"]
        assert 0 <= result["score"] <= result["inherent"] <= 100
        for i, value in enumerate(indexes):
            if value:
                assert scores[indexes[:i] + (value-1,) + indexes[i+1:]] <= result["score"]


def test_bands_and_decisions():
    assert [band_for(i, RULES) for i in [0,20,21,40,41,60,61,80,81,100]] == [
        level for level in RULES.bands for _ in range(2)]
    for score, decision in [(40,"Accept"), (41,"Refer"), (80,"Refer"), (81,"Decline")]:
        assert decision_for(score, score, [], RULES)[0] == decision


def test_appetite_changes_without_changing_score():
    rules = RULES.model_copy(deep=True)
    rules.appetite.refer_from = 4
    assert assess(company(incidents=1), GOOD)["decision"] == "Accept"
    result = assess(company(incidents=1), GOOD, rules)
    assert (result["score"], result["decision"]) == (5,"Refer")


def test_bad_weights_rejected():
    raw = RULES.model_dump()
    raw["categories"]["Business resilience"]["frequency"] += 1
    with pytest.raises(ValidationError):
        Rules.model_validate(raw)


def test_material_dependencies_and_recovery_gap():
    primary = Service(role="Cloud", name="A", criticality="Critical",
                      alternative="No", failover="Untested")
    exposure = Exposure(services=[primary], rto_hours=8, downtime_hours=3)
    result = assess(company(exposure=exposure), GOOD)
    assert any("downtime" in r for r in result["reasons"])
    assert any("alternative" in r for r in result["reasons"])
    exposure.services.append(Service(role="Identity", name="B", criticality="Low"))
    assert assess(company(exposure=exposure), GOOD)["score"] == result["score"]


def test_incident_status_is_independent_of_score():
    profile = company(incidents=1)
    open_case = assess(profile, GOOD.model_copy(update={"unresolved":"Yes"}))
    assert open_case["score"] == assess(profile, GOOD)["score"]
    assert open_case["decision"] == "Refer"
