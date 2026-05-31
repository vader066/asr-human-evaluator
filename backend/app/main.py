from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager
from pathlib import Path
from starlette.middleware.base import BaseHTTPMiddleware
import torch
import logging
from qwen_asr import Qwen3ASRModel

from app.api.router.transcription import router as transcription_router
from app.api.router.auth import router as auth_router
from app.api.router.sentiment import router as sentiment_router
from app.api.router.pre_transcriptions import router as pre_transcriptions_router
from app.api.router.analytics import router as analytics_router
from app.api.router.user import router as user_router
from app.db.pool import create_pool
from app.db.datasets import load_datasets_to_db
from app.api.errors import register_exception_handlers
import asyncpg

logger = logging.getLogger(__name__)


BASE_DIR = Path(__file__).resolve().parent.parent.parent
FRONTEND_DIST = BASE_DIR / "frontend_v2" / "dist"


async def load_pretranscription_datasets(pool: asyncpg.Pool):
    """Load pre-transcribed samples from Hugging Face datasets into the database."""
    try:
        logger.info("Loading pre-transcription datasets from Hugging Face...")
        await load_datasets_to_db(pool)
        logger.info("Pre-transcription datasets loaded successfully")
    except ImportError as e:
        logger.warning(f"Import error while loading datasets: {e}")
    except Exception as e:
        logger.error(f"Failed to load pre-transcription datasets: {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await create_pool()

    # Load pre-transcription datasets
    await load_pretranscription_datasets(app.state.pool)

    # Qwen 3 ASR 0.6B original
    model_base = Qwen3ASRModel.from_pretrained(
        "Qwen/Qwen3-ASR-1.7B",
        dtype=torch.bfloat16,
        device_map="cuda:0",
        max_inference_batch_size=32,
        max_new_tokens=256,
    )

    # Qwen 3 ASR 0.6B finetuned
    model_ft = Qwen3ASRModel.from_pretrained(
        "ghananlpcommunity/qwen3-asr-0.6b-ghana-twi-ewe-dagbani",
        dtype=torch.bfloat16,
        device_map="cuda:0",
        max_inference_batch_size=32,
        max_new_tokens=256,
    )

    app.state.models = {
        "base": model_base,
        "finetuned": model_ft,
    }

    yield

    await app.state.pool.close()


app = FastAPI(
    title="ASR Evaluator",
    lifespan=lifespan,
)

register_exception_handlers(app)

# API ROUTES
app.include_router(
    transcription_router,
    prefix="/api/v1",
)
app.include_router(
    auth_router,
    prefix="/api/v1",
)
app.include_router(
    sentiment_router,
    prefix="/api/v1",
)
app.include_router(
    pre_transcriptions_router,
    prefix="/api/v1",
)
app.include_router(
    analytics_router,
    prefix="/api/v1",
)
app.include_router(
    user_router,
    prefix="/api/v1",
)


# SPA FALLBACK MIDDLEWARE
class SPAFallbackMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):  # type: ignore

        response = await call_next(request)

        # Only handle 404s
        if response.status_code != 404:
            return response

        path = request.url.path

        # Ignore API routes
        if path.startswith("/api"):
            return response

        # Ignore requests for files
        # example:
        # /logo.svg
        # /main.js
        # /style.css
        if "." in path.split("/")[-1]:
            return response

        # Serve React app
        return FileResponse(FRONTEND_DIST / "index.html")


app.add_middleware(SPAFallbackMiddleware)

# STATIC FILES
# Mount audio files first
AUDIO_DIR = Path("/data/audio_files")
print("EXISTS AT STARTUP:", AUDIO_DIR.exists())
print("ABS PATH:", AUDIO_DIR.resolve())

if AUDIO_DIR.exists():
    app.mount(
        "/audio",
        StaticFiles(directory=AUDIO_DIR),
        name="audio",
    )

# Serve EVERYTHING from dist
# This includes:
# - /assets/*
# - /metadata.csv
# - /favicon.svg
# - etc.
app.mount(
    "/",
    StaticFiles(directory=FRONTEND_DIST),
    name="frontend",
)


# from fastapi import FastAPI
# from fastapi.staticfiles import StaticFiles
# from fastapi.responses import FileResponse, JSONResponse
# from contextlib import asynccontextmanager
# from pathlib import Path

# from app.api.router.transcription import router as transcription_router
# from app.api.router.auth import router as auth_router
# from app.db.pool import create_pool
# from app.api.errors import register_exception_handlers


# BASE_DIR = Path(__file__).resolve().parent.parent.parent
# FRONTEND_DIST = BASE_DIR / "frontend_v2" / "dist"


# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     app.state.pool = await create_pool()

#     yield

#     await app.state.pool.close()


# app = FastAPI(
#     title="ASR Evaluator",
#     lifespan=lifespan,
# )

# register_exception_handlers(app)

# # API ROUTES /api/v1/*
# app.include_router(
#     transcription_router,
#     prefix="/api/v1",
# )

# app.include_router(
#     auth_router,
#     prefix="/api/v1",
# )

# # STATIC ASSETS /assets/*
# app.mount(
#     "/assets",
#     StaticFiles(directory=FRONTEND_DIST / "assets"),
#     name="assets",
# )

# # ROOT STATIC FILES Add any root-level public files here

# @app.get("/metadata.csv")
# async def metadata_csv():
#     return FileResponse(FRONTEND_DIST / "metadata.csv")


# @app.get("/favicon.svg")
# async def favicon():
#     return FileResponse(FRONTEND_DIST / "favicon.svg")


# @app.get("/vite.svg")
# async def vite_svg():
#     return FileResponse(FRONTEND_DIST / "vite.svg")

# # Optional robots.txt
# @app.get("/robots.txt")
# async def robots():
#     robots_path = FRONTEND_DIST / "robots.txt"

#     if robots_path.exists():
#         return FileResponse(robots_path)

#     return JSONResponse(
#         {"detail": "Not Found"},
#         status_code=404,
#     )

# # SPA FALLBACK
# @app.get("/{full_path:path}")
# async def spa_fallback(full_path: str):

#     # Never intercept API routes
#     if full_path.startswith("api/"):
#         return JSONResponse(
#             {"detail": "Not Found"},
#             status_code=404,
#         )

#     index_file = FRONTEND_DIST / "index.html"

#     return FileResponse(index_file)
