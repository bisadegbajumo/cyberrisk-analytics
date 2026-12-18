"""Request and response types for synthetic business profiles."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

# Larger integers cannot reliably round-trip through JavaScript numbers.
MAX_SAFE = 2**53 - 1
Amount = Annotated[int, Field(strict=True, ge=0, le=MAX_SAFE)]
Positive = Annotated[int, Field(strict=True, gt=0, le=MAX_SAFE)]
Label = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Notes = Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class DataHolding(Input):
    kind: Label
    records: Amount


class Coverage(Input):
    limit: Positive
    excess: Amount


class Profile(Input):
    name: Label
    industry: Label
    country: Label
    revenue: Amount
    employees: Positive
    incidents: Amount
    incident_notes: Notes = ""
    claims: Amount
    claim_notes: Notes = ""
    sensitive_data: list[DataHolding] = Field(default_factory=list)
    cloud_providers: list[Label] = Field(default_factory=list)
    dependencies: list[Label] = Field(default_factory=list)
    coverage: Coverage | None = None


class Saved(Profile):
    reference: str
    synthetic: Literal[True] = True


class BusinessOption(BaseModel):
    name: str
    reference: str


class SearchPage(BaseModel):
    items: list[BusinessOption]
    has_more: bool
