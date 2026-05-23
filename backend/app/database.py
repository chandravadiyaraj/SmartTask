import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Default to Postgres, fallback to SQLite
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:12345@localhost:5432/smart_task_db")
FALLBACK_DATABASE_URL = "sqlite:///./tasks.db"

engine = None
SessionLocal = None

try:
    if DATABASE_URL.startswith("postgresql"):
        # Attempt Postgres connection
        print(f"Connecting to PostgreSQL...")
        engine = create_engine(
            DATABASE_URL,
            pool_pre_ping=True
        )
        # Test connection
        with engine.connect() as conn:
            pass
        print("Connected to PostgreSQL successfully!")
    else:
        raise ValueError("Not a PostgreSQL URL")
except Exception as e:
    print(f"PostgreSQL connection failed: {e}")
    print(f"Falling back to SQLite at: {FALLBACK_DATABASE_URL}")
    engine = create_engine(
        FALLBACK_DATABASE_URL,
        connect_args={"check_same_thread": False} if FALLBACK_DATABASE_URL.startswith("sqlite") else {}
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
