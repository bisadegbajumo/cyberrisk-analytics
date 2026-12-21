from itertools import combinations, product
from app.questionnaire import CONTROLS

import pytest
from pydantic import ValidationError

from app.assessment import Answers, assess, band_for, decision_for
from app.rules import RULES, Rules
from app.schemas import Exposure, Profile, Service

GOOD = Answers(**{key: "Implemented" for key in CONTROLS}, unresolved="No")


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
    assert (absent["frequency"], absent["severity"], absent["score"]) == (18, 6, 12)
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
                      backups="Absent", edr="Implemented", pam="Partial", patching="Partial",
                      segmentation="Partial", response="Partial", email="Implemented")
    result = assess(profile, answers)
    assert [result[k] for k in ("frequency", "severity", "score", "inherent")] == [45, 59, 52, 83]
    assert sum(f["maximum"] for f in result["factors"]) == 100
    assert sum(d["points"] for d in result["drivers"]) == pytest.approx(52, abs=0.01)
    improved = assess(profile, answers.model_copy(update={"mfa": "Implemented"}))
    assert improved["score"] == 46
    assert improved["decision"] == "Refer"
    assert any("backups" in r for r in improved["reasons"])


def test_every_control_pair_is_bounded_and_monotone():
    # Pairwise coverage keeps the test small as the number of controls grows.
    profile = company(incidents=1)
    assert len(CONTROLS) == 12
    assert set(CONTROLS) == set(Answers.model_fields) - {"unresolved"}
    stages = ["Implemented", "Partial", "Unknown", "Absent"]
    for a, b in combinations(CONTROLS, 2):
        scores = {}
        for i, j in product(range(4), repeat=2):
            answers = GOOD.model_copy(update={a: stages[i], b: stages[j]})
            result = assess(profile, answers)
            score = scores[i, j] = result["score"]
            assert 0 <= score <= result["inherent"] <= 100
            if i:
                assert scores[i-1, j] <= score
            if j:
                assert scores[i, j-1] <= score
        assert scores[3, 0] > 0 and scores[0, 3] > 0


@pytest.mark.parametrize("key", CONTROLS)
def test_control_followup(key):
    unknown = assess(company(), GOOD.model_copy(update={key: "Unknown"}))
    assert CONTROLS[key].evidence in unknown["missing"][0]
    assert (unknown["decision"] == "Refer") == (key in RULES.appetite.critical_controls)
    partial = assess(company(), GOOD.model_copy(update={key: "Partial"}))
    assert CONTROLS[key].action in partial["actions"]
    assert not partial["missing"]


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


def test_dashboard_breakdown_reconciles_with_score_and_review():
    profile = company(incidents=1, exposure=None)
    answers = GOOD.model_copy(update={"pam": "Unknown", "backups": "Absent"})
    result = assess(profile, answers)
    drivers = result["drivers"]
    assert [d["points"] for d in drivers] == sorted((d["points"] for d in drivers), reverse=True)
    assert drivers[0]["key"] == "backups"
    assert drivers[0]["action"] == CONTROLS["backups"].action
    assert result["missing"] == [q for d in drivers for q in d["questions"]]
    assert all(not d["action"] for d in drivers if d["key"] == "pam")
    for factor in result["factors"]:
        members = [d for d in drivers if d["category"] == factor["name"]]
        assert sum(d["points"] for d in members) == pytest.approx(factor["value"], abs=0.02)
        assert sum(d["maximum"] for d in members) == pytest.approx(factor["maximum"])
        assert factor["maximum"] == (factor["frequency_weight"] + factor["severity_weight"]) / 2


def test_zero_risk_dashboard_has_no_open_items():
    result = assess(company(), GOOD)
    assert not result["actions"] and not result["missing"]
    assert all(not d["points"] and not d["questions"] for d in result["drivers"])
