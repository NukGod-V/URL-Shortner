# database.py
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Pull the host from the environment, defaulting to localhost for local testing
DB_HOST = os.getenv("DB_HOST", "localhost")
DATABASE_URL = f"mysql+pymysql://root:rootpass@{DB_HOST}:3306/shortener_db"

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Dependency to get the database session in FastAPI
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()