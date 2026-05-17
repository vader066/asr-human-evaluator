from fastapi import APIRouter, UploadFile, File, Depends
from app.api.dependencies import getCurrentUser, get_transcription_service
from app.schemas.auth import UserContext
from app.services.transcription_service.index import TranscriptionService
from app.schemas.transcriptions import TranscriptionEvalCreate, TranscriptionEvalReq

router = APIRouter()

@router.post("/transcribe")
async def transcribe(
    file: UploadFile = File(...),
    user: UserContext = Depends(getCurrentUser),
    service: TranscriptionService = Depends(get_transcription_service)
):
    audio_bytes = await file.read()
    return await service.GetRandModelTrc(audio_bytes, user.id)

@router.post("/transcription/evaluate")
async def submitTranscriptionEvaluation(
    req: TranscriptionEvalReq,
    user: UserContext = Depends(getCurrentUser),
    service: TranscriptionService = Depends(get_transcription_service)
):
    evaluation = TranscriptionEvalCreate(
        evaluator_id=user.id,
        **req.model_dump()
    )
    return await service.AddTrcEval(evaluation)