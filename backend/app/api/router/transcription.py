from fastapi import APIRouter, UploadFile, File, Depends
from app.api.dependencies import getCurrentUser, get_transcription_service
from app.schemas.auth import UserContext
from app.services.transcription_service.index import TranscriptionService

router = APIRouter()

@router.post("/transcribe")
async def transcribe(
    file: UploadFile = File(...),
    user: UserContext = Depends(getCurrentUser),
    service: TranscriptionService = Depends(get_transcription_service)
):
    audio_bytes = await file.read()
    return await service.GetRandModelTrc(audio_bytes, user.id)