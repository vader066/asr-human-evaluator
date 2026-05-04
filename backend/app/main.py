from fastapi import FastAPI
from contextlib import asynccontextmanager
from app.api.router.transcription import router as transcription_router
from app.api.router.auth import router as auth_router

from app.db.pool import create_pool




@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await create_pool() 
    yield
    await app.state.pool.close()

app = FastAPI(lifespan=lifespan)


app.include_router(transcription_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")
