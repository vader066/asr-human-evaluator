from fastapi import APIRouter, Depends
from uuid import UUID
from app.schemas.auth import UpdateLanguagePreference, User
from app.services.user_service.index import UserService
from app.api.dependencies import get_user_service

router = APIRouter()


@router.put("/users/{user_id}/language")
async def update_user_language(
    user_id: UUID,
    body: UpdateLanguagePreference,
    service: UserService = Depends(get_user_service)
) -> User:
    """
    Update a user's language preference.
    
    Supported languages: twi, dagbani, ewe
    """
    return await service.updateUserLanguage(str(user_id), body.language)
