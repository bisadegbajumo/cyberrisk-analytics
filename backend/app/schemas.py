"""Request and response types for synthetic business profiles."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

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


class Service(Input):
    role: Literal["Cloud", "Managed service", "Identity", "SaaS", "Other software"]
    name: Label
    primary: bool = Field(default=False, strict=True)
    region: Label | None = None
    criticality: Literal["Unknown", "Low", "Moderate", "High", "Critical"] = "Unknown"
    alternative: Literal["Unknown", "Yes", "No"] = "Unknown"
    failover: Literal["Unknown", "Tested", "Partially tested", "Untested"] = "Unknown"

    @model_validator(mode="after")
    def cloud_only(self):
        if self.role != "Cloud" and (self.primary or self.region):
            raise ValueError("Only a cloud provider can have a cloud region or primary flag")
        return self


Hours = Annotated[float, Field(strict=True, ge=0, le=MAX_SAFE, allow_inf_nan=False)]


class Exposure(Input):
    services: list[Service] = Field(default_factory=list)
    rto_hours: Hours | None = None
    rpo_hours: Hours | None = None
    downtime_hours: Hours | None = None
    dependent_revenue_pct: Annotated[float, Field(strict=True, ge=0, le=100)] | None = None
    daily_extra_cost: Amount | None = None
    requested_limit: Positive | None = None

    @model_validator(mode="after")
    def validate_services(self):
        if sum(service.primary for service in self.services) > 1:
            raise ValueError("Choose only one primary cloud provider")
        keys = {(s.role, s.name.casefold(), (s.region or "").casefold()) for s in self.services}
        if len(keys) != len(self.services):
            raise ValueError("Duplicate service. Use distinct regions for separate cloud deployments.")
        return self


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
    exposure: Exposure | None = None

    @model_validator(mode="after")
    def sync_dependencies(self):
        # Keep the Stage 1B lists available to clients that read the original API.
        if self.exposure is not None:
            if "services" not in self.exposure.model_fields_set:
                self.exposure.services = [
                    *(Service(role="Cloud", name=name) for name in self.cloud_providers),
                    *(Service(role="Other software", name=name) for name in self.dependencies),
                ]
            services = self.exposure.services
            self.cloud_providers = list(dict.fromkeys(s.name for s in services if s.role == "Cloud"))
            self.dependencies = list(dict.fromkeys(s.name for s in services if s.role != "Cloud"))
        return self


class Saved(Profile):
    reference: str
    synthetic: Literal[True] = True


class BusinessOption(BaseModel):
    name: str
    reference: str


class SearchPage(BaseModel):
    items: list[BusinessOption]
    has_more: bool
