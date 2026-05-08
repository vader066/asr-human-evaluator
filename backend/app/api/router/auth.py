from fastapi import APIRouter, Depends, Response, Cookie
from app.schemas.auth import LoginRequest, UserCreate
from app.services.auth_service.index import AuthService
from app.api.dependencies import get_auth_service
from typing import Optional

router = APIRouter()

@router.post("/login")
async def login(
    body: LoginRequest,
    response: Response,
    service: AuthService = Depends(get_auth_service)
):
    result = await service.Login(body.email, body.password)
    response.set_cookie(
        key="refresh_token",
        value=result.refresh_token,
        httponly=True,
        secure=True,   # set False only in local dev
        samesite="lax"
    )

    return {"access_token": result.access_token, "user": result.user.last_name}

@router.post("/signup")
async def signup(
    body: UserCreate,
    service: AuthService = Depends(get_auth_service)
):
    result = await service.CreateUser(body)


    return {"user": result}

@router.post("/refresh")
async def refresh(
    response: Response,
    refresh_token: Optional[str] = Cookie(None),
    service: AuthService = Depends(get_auth_service)
):
    if not refresh_token:
        return {"error": "No refresh token provided"}, 401
    
    result = await service.Refresh(refresh_token)
    response.set_cookie(
        key="refresh_token",
        value=result.refresh_token,
        httponly=True,
        secure=True,   # set False only in local dev
        samesite="lax"
    )
    
    return {"access_token": result.access_token}

@router.post("/logout")
async def logout(
    response: Response,
    refresh_token: Optional[str] = Cookie(None),
    service: AuthService = Depends(get_auth_service)
):
    if not refresh_token:
        return {"message": "Successfully logged out"}
    
    await service.Logout(refresh_token)
    
    response.delete_cookie(
        key="refresh_token",
        httponly=True,
        secure=True,   # set False only in local dev
        samesite="lax"
    )
    
    return {"message": "Successfully logged out"}