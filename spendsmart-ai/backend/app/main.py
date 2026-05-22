import os
import sys
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Ensure backend root is in PYTHONPATH
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from .database import engine, Base
from .api import auth, transactions, analytics, ai, export

# Load environment variables
load_dotenv()

# Create tables in SQLite
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SpendSmart AI API",
    description="Backend services for the student AI-powered expense tracker",
    version="1.0.0"
)

# CORS setup
# React app runs on http://localhost:5173 by default with Vite
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(transactions.router)
app.include_router(analytics.router)
app.include_router(ai.router)
app.include_router(export.router)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "Welcome to SpendSmart AI API. Backend and ML pipelines are ready."
    }
