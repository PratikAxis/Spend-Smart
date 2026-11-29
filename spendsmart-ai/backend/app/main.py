import os
import sys
from pathlib import Path
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

# Ensure backend root is in PYTHONPATH
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from .database import engine, Base, SessionLocal, get_db
from .api import auth, transactions, analytics, ai, export, rewards

# Load environment variables
load_dotenv()


def run_startup_migrations_and_seeds():
    """Create tables, apply lightweight column migrations, and seed default partners."""
    Base.metadata.create_all(bind=engine)

    inspector = inspect(engine)
    if inspector.has_table("users"):
        existing_cols = {col["name"] for col in inspector.get_columns("users")}
        with engine.begin() as conn:
            if "reward_points" not in existing_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN reward_points INTEGER DEFAULT 0"))
            if "user_tier" not in existing_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN user_tier VARCHAR DEFAULT 'Bronze'"))

    db_session = SessionLocal()
    try:
        rewards.seed_partners_if_empty(db_session)
    finally:
        db_session.close()


run_startup_migrations_and_seeds()

app = FastAPI(
    title="SpendSmart AI API",
    description="Backend services for the student AI-powered expense tracker",
    version="1.0.0"
)


def _normalize_origin(raw: str) -> str:
    origin = raw.strip().rstrip("/")
    if origin and not origin.startswith(("http://", "https://")):
        origin = f"https://{origin}"
    return origin


def _get_cors_origins() -> list[str]:
    origins = {
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    }
    env_origins = os.getenv("ALLOWED_ORIGINS", "")
    for item in env_origins.split(","):
        normalized = _normalize_origin(item)
        if normalized:
            origins.add(normalized)

    frontend_url = os.getenv("FRONTEND_URL", "")
    if frontend_url:
        origins.add(_normalize_origin(frontend_url))

    return sorted(origins)


cors_kwargs = {
    "allow_origins": _get_cors_origins(),
    "allow_credentials": True,
    "allow_methods": ["*"],
    "allow_headers": ["*"],
}

# Allow Render preview/production static site subdomains when hosted on Render
if os.getenv("RENDER") or os.getenv("ALLOW_RENDER_ORIGINS", "").lower() == "true":
    cors_kwargs["allow_origin_regex"] = r"https://[a-zA-Z0-9-]+\.onrender\.com"

app.add_middleware(CORSMiddleware, **cors_kwargs)

# Include routers
app.include_router(auth.router)
app.include_router(transactions.router)
app.include_router(analytics.router)
app.include_router(ai.router)
app.include_router(export.router)
app.include_router(rewards.router)


@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        return {"status": "healthy", "database": "connected"}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}")


# Serve built frontend SPA when deployed as a single combined service
FRONTEND_DIST_DIR = Path(
    os.getenv(
        "FRONTEND_DIST_DIR",
        Path(__file__).resolve().parents[2] / "frontend" / "dist"
    )
)
SERVE_FRONTEND = os.getenv("SERVE_FRONTEND", "auto").lower()
_should_serve_frontend = (
    SERVE_FRONTEND == "true"
    or (SERVE_FRONTEND == "auto" and FRONTEND_DIST_DIR.is_dir() and (FRONTEND_DIST_DIR / "index.html").is_file())
)

if _should_serve_frontend:
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        candidate = (FRONTEND_DIST_DIR / full_path).resolve()
        if full_path and candidate.is_file() and FRONTEND_DIST_DIR.resolve() in candidate.parents:
            return FileResponse(candidate)
        return FileResponse(FRONTEND_DIST_DIR / "index.html")
else:
    @app.get("/")
    def read_root():
        return {
            "status": "online",
            "message": "Welcome to SpendSmart AI API. Backend and ML pipelines are ready."
        }
