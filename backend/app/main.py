# app/main.py
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pathlib import Path
import logging
from contextlib import asynccontextmanager

from app.database import engine, Base
from app.models.user import User
from app.routes import (
    user_routes,
    auth_routes,
    pricing_routes,
    project_routes,
    note_routes,
    activity_routes,
    link_routes,
    invoice_routes,
    transaction_routes,
    calculator_routes,
    pricing_calculation_snapshot_routes,
)


from fastapi.middleware.cors import CORSMiddleware



@asynccontextmanager
async def lifespan(app: FastAPI):
    # dev-initialization of the database
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield

# setup FastAPI application with lifespan context manager
app = FastAPI(title="PriceStack API", version="0.1.0", lifespan=lifespan)

# Register routes
app.include_router(user_routes)
app.include_router(auth_routes)
app.include_router(pricing_routes)
app.include_router(project_routes)
app.include_router(note_routes)
app.include_router(activity_routes)
app.include_router(link_routes)
app.include_router(invoice_routes)
app.include_router(transaction_routes)
app.include_router(calculator_routes)
app.include_router(pricing_calculation_snapshot_routes)

# CORS middleware configuration for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,  # обязательно False
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static files (e.g., user avatars) from backend/static
# Ensure the directory exists so StaticFiles can mount reliably even on first run
STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
STATIC_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
