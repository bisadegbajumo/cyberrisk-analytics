"""Isolate the prototype fixture from operational data."""
import sqlalchemy as sa
from alembic import op

revision = "001_demo"
down_revision = None


def upgrade():
    cases = op.create_table(
        "demo_cases",
        sa.Column("reference", sa.String, primary_key=True),
        sa.Column("name", sa.String, nullable=False),
        sa.Column("industry", sa.String, nullable=False),
        *(sa.Column(key, sa.Integer, nullable=False)
          for key in ("revenue", "employees", "incidents", "cover")),
    )
    op.bulk_insert(cases, [dict(
        reference="CR-2026-0142", name="Northbridge Tools Ltd",
        industry="Manufacturing", revenue=5000000, employees=75,
        incidents=1, cover=1000000,
    )])


def downgrade():
    op.drop_table("demo_cases")
