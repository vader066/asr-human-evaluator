from fastapi import APIRouter, Depends, Response, Cookie
from app.schemas.auth import LoginRequest, UserCreate, LoginResponse, RefreshResponse
from app.services.auth_service.index import AuthService
from app.api.dependencies import get_auth_service
from typing import Optional

router = APIRouter()

@router.post("/login")
async def login(
    body: LoginRequest,
    response: Response,
    service: AuthService = Depends(get_auth_service)
) -> LoginResponse:
    result = await service.Login(body.email, body.password)
    response.set_cookie(
        key="refresh_token",
        value=result.refresh_token,
        httponly=True,
        secure=False,   # set False only in local dev
        samesite="lax"
    )

    return LoginResponse(
        access_token=result.access_token,
        refresh_token= "",
        user=result.user
    )

@router.post("/signup")
async def signup(
    body: UserCreate,
    response: Response,
    service: AuthService = Depends(get_auth_service)
):
    await service.CreateUser(body)
    login_result = await service.Login(body.email, body.password)
    response.set_cookie(
        key="refresh_token",
        value=login_result.refresh_token,
        httponly=True,
        secure=False,   # set False only in local dev
        samesite="lax"
    )


    return LoginResponse(
        access_token=login_result.access_token,
        refresh_token= "",
        user=login_result.user
    )

@router.post("/refresh")
async def refresh(
    response: Response,
    refresh_token: Optional[str] = Cookie(None),
    service: AuthService = Depends(get_auth_service)
):
    if not refresh_token:
        return {"error": "No refresh token provided"}, 401
    
    try:
        result = await service.Refresh(refresh_token)
        
        response.set_cookie(
            key="refresh_token",
            value=result.refresh_token,
            httponly=True,
            secure=False,   # set False only in local dev
            samesite="lax"
        )
        
        return RefreshResponse(
            access_token=result.access_token,
        )
    except Exception:
        raise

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
        secure=False,   # set False only in local dev
        samesite="lax"
    )
    
    return {"message": "Successfully logged out"}