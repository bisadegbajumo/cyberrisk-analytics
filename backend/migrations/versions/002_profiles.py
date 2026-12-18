"""Add editable synthetic profiles without modifying the demo fixture."""
import sqlalchemy as sa
from alembic import op

revision = "002_profiles"
down_revision = "001_demo"


def upgrade():
    table = op.create_table(
        "businesses",
        sa.Column("reference", sa.String, primary_key=True),
        *(sa.Column(key, sa.String, nullable=False) for key in
          ("name", "industry", "country", "incident_notes", "claim_notes")),
        *(sa.Column(key, sa.BigInteger, nullable=False) for key in
          ("employees", "revenue", "incidents", "claims")),
        *(sa.Column(key, sa.JSON, nullable=False) for key in
          ("sensitive_data", "cloud_providers", "dependencies")),
        sa.Column("coverage", sa.JSON(none_as_null=True)),
    )
    op.bulk_insert(table, [
        dict(reference="CR-2026-0142", name="Northbridge Tools Ltd",
             industry="Manufacturing", country="United Kingdom",
             employees=75, revenue=5000000, incidents=1, claims=0,
             incident_notes="Phishing incident. Account access restored.", claim_notes="",
             sensitive_data=[dict(kind="Employee records", records=75)],
             cloud_providers=["Microsoft Azure"], dependencies=["Microsoft 365"],
             coverage=dict(limit=1000000, excess=5000)),
        dict(reference="CR-2026-0143", name="Willow & Finch Retail",
             industry="Retail", country="Ireland", employees=32, revenue=2100000,
             incidents=0, claims=0, incident_notes="", claim_notes="",
             sensitive_data=[dict(kind="Customer records", records=8600)],
             cloud_providers=["AWS"], dependencies=["Shopify"], coverage=None),
    ])


def downgrade():
    op.drop_table("businesses")
