import asyncpg
from app.schemas.auth import UserCreate, User
from app.utils.index import mapRecord
from typing import cast, Optional
from uuid import UUID

class UserRepository:
    def __init__(self, conn: asyncpg.Connection):
        self.conn = conn

    # creates a new user record in the database
    async def addUser(self, userReq: UserCreate) -> User:
        row =  await self.conn.fetchrow(
            "INSERT INTO users (first_name, last_name, email, role, preferred_language, created_at, updated_at ) VALUES ($1, $2, $3, $4, $5, NOW(), NOW()) RETURNING *",
            userReq.first_name,
            userReq.last_name,
            userReq.email,
            userReq.role,
            userReq.preferred_language
        )
        if row is None:
            raise ValueError("Insert failed")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, User)
    
    # retrieves a user record by its unique ID
    async def getUserByID(self, user_id: str) -> User | None:
        row = await self.conn.fetchrow(
            "SELECT * FROM users WHERE id = $1",
            user_id
        )
        if row is None:
            return None

        row = cast(asyncpg.Record, row)
        return mapRecord(row, User)
    
    # retrieves a user record by its email address
    async def getUserByEmail(self, email: str) -> User | None:
        row = await self.conn.fetchrow(
            "SELECT * FROM users WHERE email = $1",
            email
        )
        if row is None:
            return None

        row = cast(asyncpg.Record, row)
        return mapRecord(row, User)
    
    # retrieves a user's preferred language
    async def getUserLanguage(self, user_id: UUID) -> Optional[str]:
        result = await self.conn.fetchval(
            "SELECT preferred_language FROM users WHERE id = $1",
            user_id
        )
        return result
    
    # updates a user's preferred language
    async def updateUserLanguage(self, user_id: str, language: str) -> User:
        row = await self.conn.fetchrow(
            "UPDATE users SET preferred_language = $1, updated_at = NOW() WHERE id = $2 RETURNING *",
            language,
            user_id
        )
        if row is None:
            raise ValueError("User not found or update failed")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, User)