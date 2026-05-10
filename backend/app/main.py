# ────────────────────────────────────────────────
# SINGLE APP APPROACH (active)
# ────────────────────────────────────────────────
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from contextlib import asynccontextmanager
from pathlib import Path

from app.api.router.transcription import router as transcription_router
from app.api.router.auth import router as auth_router
from app.db.pool import create_pool
from app.api.errors import register_exception_handlers

# ────────────────────────────────────────────────
# LIFESPAN
# ────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await create_pool()
    yield
    await app.state.pool.close()

# ────────────────────────────────────────────────
# SINGLE APP
# ────────────────────────────────────────────────
app = FastAPI(title="ASR Evaluator", lifespan=lifespan)
register_exception_handlers(app)

# API routes FIRST (before catch-all)
app.include_router(transcription_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")

# Frontend static files
frontend_dist = Path(__file__).parent.parent.parent / "frontend_v2" / "dist"

# Mount static assets
app.mount(
    "/assets",
    StaticFiles(directory=frontend_dist / "assets"),
    name="assets"
)

# SPA fallback - serve index.html for all non-existent routes
@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    # Exclude API and special paths - these should be handled by routers
    if full_path.startswith("api/") or full_path.startswith(".well-known"):
        not_found_path = frontend_dist / "404.html"
        if not_found_path.exists():
            return FileResponse(not_found_path, status_code=404)
        return JSONResponse({"detail": "Not Found"}, status_code=404)
    
    # Try to serve index.html for SPA routing
    index_path = frontend_dist / "index.html"
    if index_path.exists():
        return FileResponse(index_path)
    
    # Fallback to 404.html if index.html doesn't exist
    not_found_path = frontend_dist / "404.html"
    if not_found_path.exists():
        return FileResponse(not_found_path, status_code=404)
    
    # Last resort - return JSON 404
    return JSONResponse({"detail": "Not Found"}, status_code=404)


# ────────────────────────────────────────────────
# NESTED APP APPROACH (commented out)
# ────────────────────────────────────────────────
# from fastapi import FastAPI
# from fastapi.staticfiles import StaticFiles
# from fastapi.responses import FileResponse
# from contextlib import asynccontextmanager
# from pathlib import Path

# from app.api.router.transcription import router as transcription_router
# from app.api.router.auth import router as auth_router
# from app.db.pool import create_pool
# from app.api.errors import register_exception_handlers

# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     app.state.pool = await create_pool()
#     yield
#     await app.state.pool.close()

# api_app = FastAPI(title="ASR Evaluator API")
# register_exception_handlers(api_app)

# api_app.include_router(transcription_router)
# api_app.include_router(auth_router)

# app = FastAPI(title="ASR Evaluator", lifespan=lifespan)

# app.mount("/api/v1", api_app)

# frontend_dist = Path(__file__).parent.parent.parent / "frontend_v2" / "dist"

# app.mount(
#     "/assets",
#     StaticFiles(directory=frontend_dist / "assets"),
#     name="assets"
# )

# @app.get("/{full_path:path}")
# async def serve_spa(full_path: str):
#     if full_path.startswith(".well-known"):
#         return FileResponse(frontend_dist / full_path, status_code=404)
#     
#     index_file = frontend_dist / "index.html"
#     if not index_file.exists():
#         return FileResponse(frontend_dist / "404.html" if (frontend_dist / "404.html").exists() else index_file, status_code=404)
#     return FileResponse(index_file)