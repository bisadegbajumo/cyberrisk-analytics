from pathlib import Path

from sqlalchemy import BigInteger, ForeignKey, JSON, LargeBinary, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

DATABASE_URL = f"sqlite:///{Path(__file__).resolve().parents[1] / 'analytics.sqlite3'}"
engine = create_engine(DATABASE_URL)


class Base(DeclarativeBase):
    pass


class DemoCase(Base):
    """Read-only synthetic example, separate from future business records."""

    __tablename__ = "demo_cases"
    reference: Mapped[str] = mapped_column(primary_key=True)
    name: Mapped[str]
    industry: Mapped[str]
    revenue: Mapped[int]
    employees: Mapped[int]
    incidents: Mapped[int]
    cover: Mapped[int]


class Business(Base):
    __tablename__ = "businesses"

    reference: Mapped[str] = mapped_column(primary_key=True)
    name: Mapped[str]
    industry: Mapped[str]
    country: Mapped[str]
    revenue: Mapped[int] = mapped_column(BigInteger)
    employees: Mapped[int] = mapped_column(BigInteger)
    incidents: Mapped[int] = mapped_column(BigInteger)
    incident_notes: Mapped[str]
    claims: Mapped[int] = mapped_column(BigInteger)
    claim_notes: Mapped[str]
    sensitive_data: Mapped[list[dict]] = mapped_column(JSON)
    cloud_providers: Mapped[list[str]] = mapped_column(JSON)
    dependencies: Mapped[list[str]] = mapped_column(JSON)
    coverage: Mapped[dict | None] = mapped_column(JSON(none_as_null=True))
    exposure: Mapped[dict | None] = mapped_column(JSON(none_as_null=True))
    questionnaire: Mapped[dict | None] = mapped_column(JSON(none_as_null=True))


class Snapshot(Base):
    """Append-only, including the exact report issued at assessment time."""

    __tablename__ = "assessments"
    id: Mapped[str] = mapped_column(primary_key=True)
    reference: Mapped[str] = mapped_column(ForeignKey("businesses.reference"), index=True)
    created_at: Mapped[str]
    version: Mapped[str]
    score: Mapped[int]
    level: Mapped[str]
    decision: Mapped[str]
    payload: Mapped[dict] = mapped_column(JSON)
    pdf: Mapped[bytes] = mapped_column(LargeBinary)
