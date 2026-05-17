from fastapi import APIRouter, UploadFile, File, Depends
from app.api.dependencies import getCurrentUser, get_transcription_service
from app.schemas.auth import UserContext
from app.services.transcription_service.index import TranscriptionService
from app.schemas.transcriptions import TranscriptionEvalCreate, TranscriptionEvalBatchReq, TranscriptionEval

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
    req: TranscriptionEvalBatchReq,
    user: UserContext = Depends(getCurrentUser),
    service: TranscriptionService = Depends(get_transcription_service)
) -> list[TranscriptionEval]:
    results = []
    for eval_req in req.evaluations:
        evaluation = TranscriptionEvalCreate(
            evaluator_id=user.id,
            **eval_req.model_dump()
        )
        result = await service.AddTrcEval(evaluation)
        results.append(result)
    return results