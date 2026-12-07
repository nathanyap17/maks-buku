"""Skeleton from workspace setup. Features are added per planning/PLAN.md."""

import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

DEFAULT_ORIGINS = "http://localhost:8081,https://nathanyap17.github.io"

app = FastAPI(title="Mak's Buku API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", DEFAULT_ORIGINS).split(","),
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "ilmu_configured": bool(os.getenv("ILMU_API_KEY", "").strip()),
        "store": os.getenv("STORE", "local"),
    }
