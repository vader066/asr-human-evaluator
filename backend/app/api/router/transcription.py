from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from app.core.config import settings
import httpx

router = APIRouter()

@router.post("/transcribe")
async def transcribe(
    model_id: str = Form(...),
    file: UploadFile = File(...),
):
    if model_id != "khaya-ai-v1":
        raise HTTPException(status_code=400, detail="Unsupported model_id")

    url = "https://translation-api.ghananlp.org/asr/v1/transcribe?language=tw"
    audio_bytes = await file.read()

    headers = {
        "Ocp-Apim-Subscription-Key": settings.ASR_API_KEY,
        "Content-Type": "audio/mpeg",
    }

    async with httpx.AsyncClient() as client:
        response = await client.post(url, content=audio_bytes, headers=headers)

    if response.status_code != 200:
        raise HTTPException(status_code=500, detail=response.text)

    return response.json()