"""Freeze the business, questionnaire, rules, decision and issued document."""
import sqlalchemy as sa
from alembic import op

revision = "005_assessments"
down_revision = "004_questionnaire"


def upgrade():
    op.create_table(
        "assessments",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("reference", sa.String(), sa.ForeignKey("businesses.reference"), nullable=False),
        sa.Column("created_at", sa.String(), nullable=False),
        sa.Column("version", sa.String(), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("level", sa.String(), nullable=False),
        sa.Column("decision", sa.String(), nullable=False),
        sa.Column("payload", sa.JSON(), nullable=False),
        sa.Column("pdf", sa.LargeBinary(), nullable=False),
    )
    op.create_index("ix_assessments_reference", "assessments", ["reference"])
    if op.get_bind().dialect.name == "sqlite":
        for operation in ("UPDATE", "DELETE"):
            op.execute(f"""
                CREATE TRIGGER assessments_no_{operation.lower()}
                BEFORE {operation} ON assessments
                BEGIN SELECT RAISE(ABORT, 'Saved assessments are immutable'); END
            """)


def downgrade():
    op.drop_table("assessments")
