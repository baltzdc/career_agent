from alembic import op
from sqlalchemy import String, Text, DateTime, Integer, Float, Boolean, ForeignKey, JSON
import sqlalchemy as sa

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None

def upgrade():
    # Initial schema is generated from SQLAlchemy metadata for portability.
    from app.db.base import Base
    from app.db import models  # noqa
    bind = op.get_bind()
    Base.metadata.create_all(bind=bind)

def downgrade():
    from app.db.base import Base
    from app.db import models  # noqa
    bind = op.get_bind()
    Base.metadata.drop_all(bind=bind)
