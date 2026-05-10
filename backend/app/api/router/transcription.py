from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Depends
from app.core.config import settings
import httpx
from app.api.dependencies import getCurrentUser
from app.schemas.auth import UserContext
from app.utils.errors import BadRequestError

router = APIRouter()

@router.post("/transcribe")
async def transcribe(
    model_id: str = Form(...),
    file: UploadFile = File(...),
    user: UserContext = Depends(getCurrentUser)
):
    if model_id != "khaya-ai-v1":
        raise HTTPException(status_code=400, detail="Unsupported model_id")
    
    print(f"Received transcription request from user {user.id} for model {model_id} with file {file.filename}")

    url = "https://translation-api.ghananlp.org/asr/v1/transcribe?language=tw"
    audio_bytes = await file.read()

    headers = {
        "Ocp-Apim-Subscription-Key": settings.ASR_API_KEY,
        "Content-Type": "audio/mpeg",
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(url, content=audio_bytes, headers=headers)
    except httpx.ReadTimeout:
        raise BadRequestError("Audio transcription took too long. Please record again with clearer speech.")
    except httpx.RequestError as e:
        raise BadRequestError(f"Failed to transcribe audio: {str(e)}")

    if response.status_code != 200:
        raise HTTPException(status_code=500, detail=response.text)

    return response.json()