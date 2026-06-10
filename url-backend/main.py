# main.py
import os
import redis
from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, HttpUrl
from sqlalchemy.orm import Session

# Custom architecture components
from database import engine, Base, get_db
import models
import utils.base62 as base62
from utils.snowflake import id_generator
from utils.rate_limiter import RateLimiter
from fastapi.middleware.cors import CORSMiddleware

Base.metadata.create_all(bind=engine)
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
redis_client = redis.Redis(host=REDIS_HOST, port=6379, db=0, decode_responses=True)

app = FastAPI(title="Distributed Production URL Shortener")


class URLCreateRequest(BaseModel):
    long_url: HttpUrl


class URLResponse(BaseModel):
    short_url: str
    original_url: str

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, change this to your frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── POST ROUTE (With Built-in Rate Limiting Dependency) ─────────────────────
@app.post("/api/shorten", response_model=URLResponse, dependencies=[Depends(RateLimiter(limit=5, window_seconds=60))])
def shorten_url(request: URLCreateRequest, db: Session = Depends(get_db)):
    """
    Accepts a long URL, generates a Snowflake ID, saves to MySQL, and primes Redis.
    Throttled via Redis Sliding Window to prevent DB resource exhaustion.
    """
    url_str = str(request.long_url)
    unique_id = id_generator.generate()
    short_code = base62.encode(unique_id)

    db_item = models.URLItem(id=unique_id, short_code=short_code, long_url=url_str)
    db.add(db_item)
    db.commit()

    redis_client.setex(short_code, 86400, url_str)

    domain = "http://localhost:8000"
    return URLResponse(
        short_url=f"{domain}/{short_code}",
        original_url=url_str
    )


# ── GET ROUTE (Kept unthrottled for high performance) ───────────────────────
@app.get("/{short_code}")
def redirect_to_url(short_code: str, db: Session = Depends(get_db)):
    cached_url = redis_client.get(short_code)

    if cached_url:
        print(f"⚡ CACHE HIT! Serving {short_code} instantly from RAM.")
        return RedirectResponse(url=cached_url)

    print(f"🐢 CACHE MISS! Searching disk storage (MySQL) for {short_code}.")

    try:
        unique_id = base62.decode(short_code)
    except ValueError:
        raise HTTPException(status_code=400, detail="Malformed short code.")

    db_item = db.query(models.URLItem).filter(models.URLItem.id == unique_id).first()

    if not db_item:
        raise HTTPException(status_code=404, detail="Short URL not found.")

    redis_client.setex(short_code, 86400, db_item.long_url)
    return RedirectResponse(url=db_item.long_url)