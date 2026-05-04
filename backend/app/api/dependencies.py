from fastapi import Depends
from app.db.deps import get_connection
from app.repositories.user import UserRepository
from app.repositories.auth import AuthRepository
from app.services.user_service.index import UserService
from app.services.auth_service.index import AuthService
import asyncpg

async def get_user_service(conn: asyncpg.Connection = Depends(get_connection)) -> UserService:
    repo = UserRepository(conn)
    return UserService(repo)

async def get_auth_service(conn: asyncpg.Connection = Depends(get_connection)) -> AuthService:
    user_repo = UserRepository(conn)
    user_service = UserService(user_repo)
    auth_repo = AuthRepository(conn)
    return AuthService(auth_repo, user_service)