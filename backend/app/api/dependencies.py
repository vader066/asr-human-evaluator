import jwt
from fastapi import Depends, Request
from typing import Any, cast
from uuid import UUID
from app.db.deps import get_connection
from app.schemas.auth import UserContext, UserRole
from app.utils.errors import AuthorizationError, AuthenticationError
from app.repositories.user import UserRepository
from app.repositories.auth import AuthRepository
from app.services.user_service.index import UserService
from app.services.auth_service.index import AuthService
from app.core.config import settings
import asyncpg

async def get_user_service(conn: asyncpg.Connection = Depends(get_connection)) -> UserService:
    repo = UserRepository(conn)
    return UserService(repo)

async def get_auth_service(conn: asyncpg.Connection = Depends(get_connection)) -> AuthService:
    user_repo = UserRepository(conn)
    user_service = UserService(user_repo)
    auth_repo = AuthRepository(conn)
    return AuthService(auth_repo, user_service)

# wire up the environment variables later !!!!!!!!!!!!!!!!
ALGORITHM = settings.ALGORITHM


async def getCurrentUser(request: Request, service: AuthService = Depends(get_auth_service)) -> UserContext:
    """
    Auth middleware that implements the following logic:
    - Require access token in header as bearer
    - If present validate access token
    - Unauthorize only if token invalid
    - If missing or expired check if has refresh cookie
    - If no cookie respond unauthorized
    - If has refresh cookie attempt refresh
    - if refresh fails respond unauthorized
    - after auth provide user data for all services
    """
    token = request.headers.get("Authorization")

    # If present validate access token
    if token:
        try:
            token = token.replace("Bearer ", "")
            payload = jwt.decode(token, settings.ACCESS_TOKEN_SECRET, algorithms=[ALGORITHM])
            return getContextUserFromToken(payload)

        except jwt.ExpiredSignatureError:
            # Token expired, check for refresh cookie
            pass
        except jwt.InvalidTokenError:
            raise AuthorizationError("Invalid access token")

    # If missing or expired, check if has refresh cookie
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise AuthenticationError("Unauthorized")

    # Attempt refresh
    try:
        login_response = await service.Refresh(refresh_token)
        # Decode the new access token to get user data
        payload = jwt.decode(login_response.access_token, settings.ACCESS_TOKEN_SECRET, algorithms=[ALGORITHM])
        return getContextUserFromToken(payload)
    except Exception:
        raise AuthenticationError("Unauthorized")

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
