"""Keep one editable questionnaire per business, separate from profile edits."""
import sqlalchemy as sa
from alembic import op

revision = "004_questionnaire"
down_revision = "003_exposure"


def upgrade():
    op.add_column("businesses", sa.Column("questionnaire", sa.JSON(none_as_null=True)))


def downgrade():
    op.drop_column("businesses", "questionnaire")
