from uuid import UUID

import asyncpg
from app.schemas.auth import UserAuth, RefreshSession
from app.utils.index import mapRecord
from typing import cast

class AuthRepository:
    def __init__(self, conn: asyncpg.Connection):
        self.conn = conn

    # creates a new user_auth record in the database
    async def addUserAuth(self, userAuth: UserAuth) -> UserAuth:
        row =  await self.conn.fetchrow(
            "INSERT INTO user_auth (id, password_hash, created_at, updated_at ) VALUES ($1, $2, NOW(), NOW()) RETURNING *",
            userAuth.id,
            userAuth.password_hash
        )
        if row is None:
            raise ValueError("Insert failed")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, UserAuth)
    

        # retrieves a refresh session record by its unique ID
    
    async def getUserAuth(self, user_id: UUID) -> UserAuth | None:
        row = await self.conn.fetchrow(
            "SELECT * FROM user_auth WHERE id = $1",
            user_id
        )
        if row is None:
            return None

        row = cast(asyncpg.Record, row)
        return mapRecord(row, UserAuth)

    # creates a new refresh session record in the database
    async def addRefreshSession(self, refreshSession: RefreshSession) -> RefreshSession:
        row =  await self.conn.fetchrow(
            "INSERT INTO refresh_sessions (id, user_id, token_hash, expires_at, created_at, updated_at ) VALUES ($1, $2, $3, $4, NOW(), NOW()) RETURNING *",
            refreshSession.id,
            refreshSession.user_id,
            refreshSession.token_hash,
            refreshSession.expires_at,
        )
        if row is None:
            raise ValueError("Insert failed")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, RefreshSession)
    
    # retrieves a refresh session record by its unique ID
    async def getRefreshSession(self, session_id: str) -> RefreshSession | None:
        row = await self.conn.fetchrow(
            "SELECT * FROM refresh_sessions WHERE id = $1",
            session_id
        )
        if row is None:
            return None

        row = cast(asyncpg.Record, row)
        return mapRecord(row, RefreshSession)
    
    # updates an existing refresh session record in the database
    async def updateRefreshSession(self, refreshSession: RefreshSession) -> RefreshSession:
        row =  await self.conn.fetchrow(
            "UPDATE refresh_sessions SET user_id = $2, token_hash = $3, expires_at = $4, revoked_at = $5, updated_at = NOW() WHERE id = $1 RETURNING *",
            refreshSession.id,
            refreshSession.user_id,
            refreshSession.token_hash,
            refreshSession.expires_at,
            refreshSession.revoked_at
        )
        if row is None:
            raise ValueError("Update failed")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, RefreshSession)
    