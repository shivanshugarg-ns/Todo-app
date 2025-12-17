import logging
import pathlib

from fastapi import FastAPI
from fastapi.responses import RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.router import api_router
from app.middleware.logging import add_logging_middleware
from app.middleware.rate_limit import add_rate_limit_middleware
from app.storage.todos import todos_db

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Todo API",
    description="A simple Todo API with CRUD operations",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

add_logging_middleware(app)
add_rate_limit_middleware(app)

app.include_router(api_router)

_UI_DIR = pathlib.Path(__file__).resolve().parent / "ui"
app.mount("/ui", StaticFiles(directory=str(_UI_DIR), html=True), name="ui")


@app.get("/ui", include_in_schema=False)
async def ui_root():
    return RedirectResponse(url="/ui/index.html")


@app.get("/", response_model=dict)
async def root():
    """
    Root endpoint with API information.
    """
    return {
        "message": "Todo API",
        "version": "1.0.0",
        "docs": "/docs",
        "redoc": "/redoc",
        "todos_count": len(todos_db),
    }
