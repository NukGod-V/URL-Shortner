# models.py
from sqlalchemy import Column, String, BigInteger, DateTime
from datetime import datetime
from database import Base


class URLItem(Base):
    __tablename__ = "urls"

    # The Snowflake ID goes here!
    id = Column(BigInteger, primary_key=True, index=True, autoincrement=False)

    # We store the short code just in case we need to search by it directly
    short_code = Column(String(10), unique=True, index=True, nullable=False)

    # The actual destination
    long_url = Column(String(2048), nullable=False)

    # Analytics / Housekeeping
    created_at = Column(DateTime, default=datetime.utcnow)