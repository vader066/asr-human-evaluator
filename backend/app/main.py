from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager
from pathlib import Path
from starlette.middleware.base import BaseHTTPMiddleware

from app.api.router.transcription import router as transcription_router
from app.api.router.auth import router as auth_router
from app.db.pool import create_pool
from app.api.errors import register_exception_handlers


BASE_DIR = Path(__file__).resolve().parent.parent.parent
FRONTEND_DIST = BASE_DIR / "frontend_v2" / "dist"

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await create_pool()

    # Gemma 4 2B original
    model_orig, tokenizer_orig = FastLanguageModel.from_pretrained(
        model_name="unsloth/gemma-4-2b-it-bnb-4bit",  # confirm exact name
        max_seq_length=2048,
        load_in_4bit=True,
    )
    FastLanguageModel.for_inference(model_orig)

    # Gemma 4 2B finetuned (same loading, different weights)
    model_ft, tokenizer_ft = FastLanguageModel.from_pretrained(
        model_name="ghananlpcommunity/gemma-4-2b-finetuned",  # their HF path
        max_seq_length=2048,
        load_in_4bit=True,
    )
    FastLanguageModel.for_inference(model_ft)

    app.state.models = {
        "gemma_original":  (model_orig, tokenizer_orig),
        "gemma_finetuned": (model_ft, tokenizer_ft),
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


# SPA FALLBACK MIDDLEWARE
class SPAFallbackMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):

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