"""Load the illustrative model once and reject malformed configurations at startup."""
from pathlib import Path
from typing import Annotated, Literal, get_args

from pydantic import Field, model_validator

from .schemas import Input, Positive

Stage = Literal["Implemented", "Partial", "Absent", "Unknown"]
Control = Literal["mfa", "backups", "recovery", "training", "edr", "pam",
                  "patching", "vulnerability", "email", "segmentation", "response", "third_party"]
Percent = Annotated[int, Field(strict=True, ge=0, le=100)]
INPUTS = {*get_args(Control), "records",
          "interruption", "recovery_gap", "services", "incidents"}


class Category(Input):
    frequency: Percent
    severity: Percent
    inputs: dict[str, Percent]


class Appetite(Input):
    refer_from: Percent
    decline_from: Percent
    critical_controls: list[Control]
    mandatory_review: dict[Control, list[Stage]]
    unknown_count: Annotated[int, Field(strict=True, ge=1, le=len(get_args(Control)))]
    unresolved_incident: bool
    critical_dependency_without_alternative: bool
    recovery_gap: bool


class Rules(Input):
    version: str
    bands: dict[str, Percent]
    penalties: dict[Stage, Percent]
    categories: dict[str, Category]
    incident_cap: Positive
    record_cap: Positive
    service_criticality: dict[str, Percent]
    appetite: Appetite

    @model_validator(mode="after")
    def validate_rules(self):
        if list(self.bands) != ["Very low", "Low", "Moderate", "High", "Critical"]:
            raise ValueError("Expected five ordered risk bands")
        limits = list(self.bands.values())
        if limits != sorted(set(limits)) or limits[-1] != 100 or not limits[0]:
            raise ValueError("Band ceilings must increase to 100")
        if self.appetite.refer_from >= self.appetite.decline_from:
            raise ValueError("Referral must precede decline")
        if set(self.penalties) != {"Implemented", "Partial", "Absent", "Unknown"}:
            raise ValueError("Incomplete control penalties")
        if not (self.penalties["Implemented"] == 0 < self.penalties["Partial"]
                <= self.penalties["Unknown"] <= self.penalties["Absent"] == 100):
            raise ValueError("Invalid penalty order")
        if set(self.service_criticality) != {"Low", "Moderate", "High", "Critical"}:
            raise ValueError("Missing service criticality")
        categories = list(self.categories.values())
        keys = [key for c in categories for key in c.inputs]
        if len(categories) != 6 or set(keys) != INPUTS or len(keys) != len(INPUTS):
            raise ValueError("Use each input once across six categories")
        if any(sum(c.inputs.values()) != 100 or not all(c.inputs.values())
               or c.frequency + c.severity == 0 for c in categories):
            raise ValueError("Each category needs positive weights totalling 100")
        if sum(c.frequency for c in categories) != 100 or sum(c.severity for c in categories) != 100:
            raise ValueError("Each indicator must have 100 total weight")
        return self


RULES = Rules.model_validate_json(
    (Path(__file__).resolve().parents[1] / "config" / "scoring_v1.json").read_text()
)
