from fastapi import APIRouter, Depends
from uuid import UUID
from app.schemas.auth import UpdateLanguagePreference, User
from app.services.user_service.index import UserService
from app.services.pre_transriptions_service.index import PreTranscriptionService
from app.api.dependencies import get_user_service, get_pre_transcription_service

router = APIRouter()


@router.put("/users/{user_id}/language")
async def update_user_language(
    user_id: UUID,
    body: UpdateLanguagePreference,
    user_service: UserService = Depends(get_user_service),
    pre_trans_service: PreTranscriptionService = Depends(get_pre_transcription_service)
) -> User:
    """
    Update a user's language preference.
    Unassigns tasks in different languages and assigns new tasks in the preferred language.
    
    Supported languages: twi, dagbani, ewe
    """
    # Update language preference
    user = await user_service.updateUserLanguage(str(user_id), body.language)
    
    # Handle task reassignment based on new language preference
    await pre_trans_service.handleLanguagePreferenceChange(user_id, body.language)
    
    return user
