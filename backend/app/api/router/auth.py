from fastapi import APIRouter, Depends, Response
from app.schemas.auth import LoginRequest, UserCreate
from app.services.auth_service.index import AuthService
from app.api.dependencies import get_auth_service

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

    return {"access_token": result.access_token}

@router.post("/signup")
async def signup(
    body: UserCreate,
    service: AuthService = Depends(get_auth_service)
):
    result = await service.CreateUser(body)


    return {"user": result}