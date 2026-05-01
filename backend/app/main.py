from fastapi import FastAPI, HTTPException, UploadFile, File, Form
import httpx
from app.core.config import settings

app = FastAPI()

@app.post("/api/v1/transcribe")
async def transcribe(    
    model_id: str = Form(...),
    file: UploadFile = File(...)
):
    if model_id == "khaya-ai-v1":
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
    else: 
        raise HTTPException(status_code=400, detail="Unsupported model_id")