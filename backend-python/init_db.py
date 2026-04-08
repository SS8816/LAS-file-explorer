"""Initialize database tables — drops existing schema and recreates everything fresh."""
import sys
from app.database import Base, engine

# Import ALL models so SQLAlchemy registers them before create_all
from app.models.user import User
from app.models.ai_usage import UserAIUsage
from app.models.well import Well, WellCurve, WellData, CurveStatistics  # noqa: F401

print("Dropping all existing tables...")
Base.metadata.drop_all(engine)
print("Creating all tables fresh...")
Base.metadata.create_all(engine)
print("Done!")

# Show what was created
from sqlalchemy import inspect
inspector = inspect(engine)
tables = inspector.get_table_names()
print(f"\nCreated {len(tables)} tables:")
for table in sorted(tables):
    print(f"  - {table}")