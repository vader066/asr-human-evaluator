from datetime import datetime
from enum import StrEnum
from uuid import UUID
from typing import Optional
from pydantic import BaseModel, EmailStr


class UserRole(StrEnum):
    ADMIN = "admin"
    EVALUATOR = "evaluator"

class UserContext(BaseModel):
    id: UUID
    role: UserRole
    email: EmailStr

    class Config:
        from_attributes = True

class User(UserContext):
    # id: UUID
    # role: UserRole
    first_name: str
    last_name: str
    # email: EmailStr
    preferred_language: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class UserCreate(BaseModel):
    role: UserRole
    first_name: str
    last_name: str
    email: EmailStr
    password: str
    preferred_language: Optional[str] = None

class UserAuth(BaseModel):
    id: UUID 
    password_hash: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
        
class RefreshResponse(BaseModel):
    access_token: str

class LoginResponse(BaseModel):
    access_token: str 
    refresh_token: str
    user: User

    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshSession(BaseModel):
    id: UUID
    user_id: UUID
    token_hash: str
    expires_at: datetime
    revoked_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class UpdateLanguagePreference(BaseModel):
    language: str
    
    class Config:
        from_attributes = True