import jwt
from fastapi import Depends, Request
from typing import Any, cast
from uuid import UUID
from pydantic import BaseModel, ConfigDict
from app.db.deps import get_connection
from app.schemas.auth import UserContext, UserRole
from app.utils.errors import AuthorizationError, AuthenticationError
from app.repositories.user import UserRepository
from app.repositories.auth import AuthRepository
from app.repositories.transcriptions import TranscriptionRepository
from app.repositories.audio import AudioRepository
from app.repositories.sentiment import SentimentRepository
from app.repositories.pre_transcriptions import PreTranscriptionRepository
from app.services.user_service.index import UserService
from app.services.auth_service.index import AuthService
from app.services.transcription_service.index import TranscriptionService
from app.services.audio_service.index import AudioService
from app.services.sentiment_service.index import SentimentService
from app.services.pre_transriptions_service.index import PreTranscriptionService
from app.services.analytics_service.index import AnalyticsService
from app.core.config import settings
import asyncpg


class Models(BaseModel):
    qwen3_base: Any
    qwen3_finetuned: Any
    
    model_config = ConfigDict(arbitrary_types_allowed=True)

async def get_user_service(conn: asyncpg.Connection = Depends(get_connection)) -> UserService:
    repo = UserRepository(conn)
    return UserService(repo)

async def get_models(request: Request) -> Models:
    """Get loaded models from app state"""
    return Models(
        qwen3_base=request.app.state.models["base"],
        qwen3_finetuned=request.app.state.models["finetuned"]
    )

async def get_auth_service(conn: asyncpg.Connection = Depends(get_connection)) -> AuthService:
    user_repo = UserRepository(conn)
    user_service = UserService(user_repo)
    auth_repo = AuthRepository(conn)
    return AuthService(auth_repo, user_service)

async def get_transcription_service(
    conn: asyncpg.Connection = Depends(get_connection),
    models: Models = Depends(get_models)
) -> TranscriptionService:
    transcription_repo = TranscriptionRepository(conn)
    audio_repo = AudioRepository(conn)
    audio_service = AudioService(audio_repo)
    return TranscriptionService(transcription_repo, audio_service, models.qwen3_base, models.qwen3_finetuned)

async def get_sentiment_service(
    conn: asyncpg.Connection = Depends(get_connection),
    transcription_service: TranscriptionService = Depends(get_transcription_service)
) -> SentimentService:
    sentiment_repo = SentimentRepository(conn)
    return SentimentService(sentiment_repo, transcription_service)

async def get_pre_transcription_service(
    conn: asyncpg.Connection = Depends(get_connection)
) -> PreTranscriptionService:
    pre_trans_repo = PreTranscriptionRepository(conn)
    user_repo = UserRepository(conn)
    return PreTranscriptionService(pre_trans_repo, user_repo)

async def get_analytics_service(
    conn: asyncpg.Connection = Depends(get_connection)
) -> AnalyticsService:
    return AnalyticsService(conn)

ALGORITHM = settings.ALGORITHM


async def getCurrentUser(request: Request, service: AuthService = Depends(get_auth_service)) -> UserContext:
    """
    Auth middleware that implements the following logic:
    - Require access token in header as bearer
    - If present validate access token
    - Return 401 if token is missing or invalid
    - after auth provide user data for all services
    """
    token = request.headers.get("Authorization")

    # If missing, return unauthorized
    if not token:
        raise AuthenticationError("Missing access token")
    
    # Validate access token
    try:
        token = token.replace("Bearer ", "")
        payload = jwt.decode(token, settings.ACCESS_TOKEN_SECRET, algorithms=[ALGORITHM])
        return getContextUserFromToken(payload)

    except jwt.ExpiredSignatureError:
        raise AuthenticationError("Access token expired")
    except jwt.InvalidTokenError:
        raise AuthorizationError("Invalid access token")

def getContextUserFromToken(payload: dict[str, Any]) -> UserContext:
    user_id = UUID(payload.get("sub"))
    role = str(payload.get("role"))
    email = str(payload.get("email"))

    role = cast(UserRole, role)
    # Extract the user info and return
    return UserContext(
        id=user_id,
        role=role,
        email=email
    )


async def requireAdminRole(user: UserContext = Depends(getCurrentUser)) -> UserContext:
    """
    Dependency to enforce admin-only access.
    Raises AuthorizationError if user is not an admin.
    """
    if user.role != UserRole.ADMIN:
        raise AuthorizationError("Admin access required")
    return user
