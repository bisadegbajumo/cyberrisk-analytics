"""Keep unassessed exposures unknown on existing profiles."""
import sqlalchemy as sa
from alembic import op

revision = "003_exposure"
down_revision = "002_profiles"


def upgrade():
    op.add_column("businesses", sa.Column("exposure", sa.JSON(none_as_null=True)))


def downgrade():
    op.drop_column("businesses", "exposure")
