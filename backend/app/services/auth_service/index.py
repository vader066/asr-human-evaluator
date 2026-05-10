import bcrypt
from typing import Any
import hashlib
import jwt
from uuid import uuid4, UUID
from datetime import datetime, timedelta, timezone
from app.repositories.auth import AuthRepository
from app.services.user_service.index import UserService
from app.schemas.auth import LoginResponse, UserCreate, User, UserAuth, RefreshSession
from app.utils.errors import DBError, NotFoundError, AuthenticationError
from app.core.config import settings

ALGORITHM = settings.ALGORITHM
#utils
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode(), salt)
    return hashed.decode()

def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def generate_access_token(user: User, expires_in: int = 300) -> str:
    payload: dict[str, Any] = {
        "sub": str(user.id),
        "role": str(user.role),
        "email": str(user.email),
        "exp": datetime.now(timezone.utc) + timedelta(seconds=expires_in),
    }

    return jwt.encode(payload, settings.ACCESS_TOKEN_SECRET, algorithm=ALGORITHM)

def generate_refresh_token(jti: str, user: User, expires_in_days: int = 30) -> str:
    payload: dict[str, Any] = {
        "jti": jti,
        "sub": str(user.id),
        "role": str(user.role),
        "email": str(user.email),
        "type": "refresh",
        "exp": datetime.now(timezone.utc) + timedelta(days=expires_in_days),
    }

    return jwt.encode(payload, settings.REFRESH_TOKEN_SECRET, algorithm=ALGORITHM)


class AuthService:
    def __init__(self, repo: AuthRepository, userService: UserService):
        self.repo = repo 
        self.userService = userService

    async def CreateUser(self, userReq: UserCreate) -> UserAuth:
        #Add user to users table
        try:
            user = await self.userService.createUser(userReq)
        except Exception as e:
            raise DBError("failed to create user") from e
        
        #Hash password
        passwordHash = hash_password(userReq.password)

        userAuth = UserAuth(
            id=user.id,
            password_hash=passwordHash,
            created_at=user.created_at,
            updated_at=user.updated_at
        )

        #add id and hash to user_auth table
        try:
            return await self.repo.addUserAuth(userAuth)
        except Exception as e:
            raise DBError("failed to create user auth") from e

    async def Login(self, email: str, password: str) -> LoginResponse:
        try: 
            #get user by email
            user = await self.userService.getUserByEmail(email)
            if user is None:
                raise NotFoundError("Incorrect email")
            
            #get user auth by user id
            userAuth = await self.repo.getUserAuth(user.id)
            if userAuth is None:
                raise NotFoundError("user auth not found")
            
            #verify password
            if not verify_password(password, userAuth.password_hash):
                raise ValueError("invalid password")
            
            #generate tokens
            jti = uuid4()
            accessToken = generate_access_token(user)
            refreshToken = generate_refresh_token(str(jti), user)

            #add refresh session to database

            #generate random UUID for refresh session ID (jti)
            hashedRefreshToken = hash_token(refreshToken)
            refreshSession = RefreshSession(
                id=jti,
                user_id=user.id,
                token_hash=hashedRefreshToken,
                expires_at=datetime.now(timezone.utc) + timedelta(days=30),
                revoked_at=None,
                created_at=datetime.now(timezone.utc),
                updated_at=datetime.now(timezone.utc)
            )
            await self.repo.addRefreshSession(refreshSession)

            return LoginResponse(
                access_token=accessToken,
                refresh_token=refreshToken,
                user=user
            )

        except Exception as e:
            raise AuthenticationError("failed to login") from e

    async def Refresh(self, refreshToken: str) -> LoginResponse:
        try:
            # Decode refresh token for user data
            payload = jwt.decode(refreshToken, settings.REFRESH_TOKEN_SECRET, algorithms=[ALGORITHM])
            user_id = UUID(payload.get("sub"))
            jti = str(payload.get("jti"))

            # Get refresh session from db
            refreshSession = await self.repo.getRefreshSession(jti)
            if refreshSession is None:
                raise NotFoundError("Refresh session not found")

            # Verify refresh session
            if refreshSession.revoked_at is not None:
                raise AuthenticationError("Refresh token has been revoked")

            if refreshSession.expires_at < datetime.now(timezone.utc):
                raise AuthenticationError("Refresh token has expired")

            # Verify token hash matches
            hashedRefreshToken = hash_token(refreshToken)
            if refreshSession.token_hash != hashedRefreshToken:
                raise AuthenticationError("Invalid refresh token")

            # Get user data
            user = await self.userService.getUserByID(str(user_id))
            if user is None:
                raise NotFoundError("User not found")

            # Generate new tokens
            newjti = uuid4()
            accessToken = generate_access_token(user)
            newRefreshToken = generate_refresh_token(str(newjti), user)

            # Hash new refresh token
            hashedNewRefreshToken = hash_token(newRefreshToken)

            # add refresh session in db
            newRefreshSession = RefreshSession(
                id=newjti,
                user_id=user.id,
                token_hash=hashedNewRefreshToken,
                expires_at=datetime.now(timezone.utc) + timedelta(days=30),
                revoked_at=None,
                created_at=datetime.now(timezone.utc),
                updated_at=datetime.now(timezone.utc)
            )
            await self.repo.addRefreshSession(newRefreshSession)

            return LoginResponse(
                access_token=accessToken,
                refresh_token=newRefreshToken,
                user=user
            )

        except (jwt.InvalidTokenError, ValueError) as e:
            raise AuthenticationError("Invalid refresh token") from e
        except Exception as e:
            raise AuthenticationError("Failed to refresh token") from e

    async def Logout(self, refreshToken: str) -> None:
        try:
            # Decode refresh token for user data
            payload = jwt.decode(refreshToken, settings.REFRESH_TOKEN_SECRET, algorithms=[ALGORITHM])
            jti = str(payload.get("jti"))

            # Get refresh session from db
            refreshSession = await self.repo.getRefreshSession(jti)
            if refreshSession is None:
                raise NotFoundError("Refresh session not found")

            # Verify refresh session
            if refreshSession.revoked_at is not None:
                raise AuthenticationError("Refresh token has already been revoked")

            if refreshSession.expires_at < datetime.now():
                raise AuthenticationError("Refresh token has expired")

            # Verify token hash matches
            hashedRefreshToken = hash_token(refreshToken)
            if refreshSession.token_hash != hashedRefreshToken:
                raise AuthenticationError("Invalid refresh token")

            # Update refresh session with revoked_at timestamp
            refreshSession.revoked_at = datetime.now()
            refreshSession.updated_at = datetime.now()
            await self.repo.updateRefreshSession(refreshSession)

        except (jwt.InvalidTokenError, ValueError) as e:
            raise AuthenticationError("Invalid refresh token") from e
        except Exception as e:
            raise AuthenticationError("Failed to logout") from e

        
    