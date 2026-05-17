from fastapi import APIRouter, UploadFile, File, Form, Depends
from uuid import UUID
from pydantic import BaseModel

from app.api.dependencies import getCurrentUser, get_sentiment_service
from app.schemas.auth import UserContext
from app.services.sentiment_service.index import SentimentService
from app.schemas.sentiments import SentimentEvalCreate, SentimentEval, SentimentPrediction, SentimentLabels

router = APIRouter()


class SentimentEvalRequest(BaseModel):
    prediction_id: UUID
    is_correct: bool
    actual_sentiment_id: UUID


@router.post("/sentiment/predict")
async def predict_sentiment(
    file: UploadFile = File(...),
    language: str = Form(...),
    user: UserContext = Depends(getCurrentUser),
    service: SentimentService = Depends(get_sentiment_service)
) -> SentimentPrediction:
    """
    Predict sentiment from an audio file.
    
    Args:
        file: Audio file to analyze
        language: Language of the audio (e.g., "Twi", "English")
    
    Returns:
        SentimentPrediction object with prediction details
    """
    audio_bytes = await file.read()
    
    # Use transcription service's default model (random selection)
    # model_id will be determined by the service
    prediction = await service.predict_sentiment(
        audio=audio_bytes,
        language=language,
        user_id=user.id,
        model_id=""  # Will be set by service
    )
    
    return prediction


@router.post("/sentiment/evaluate")
async def submit_sentiment_evaluation(
    request: SentimentEvalRequest,
    user: UserContext = Depends(getCurrentUser),
    service: SentimentService = Depends(get_sentiment_service)
) -> SentimentEval:
    """
    Submit an evaluation of a sentiment prediction.
    
    Args:
        prediction_id: ID of the sentiment prediction being evaluated
        is_correct: Whether the prediction was correct
        actual_sentiment_id: ID of the actual/correct sentiment label
    
    Returns:
        SentimentEval object with evaluation details
    """
    evaluation = SentimentEvalCreate(
        prediction_id=request.prediction_id,
        evaluator_id=user.id,
        is_correct=request.is_correct,
        actual_sentiment_id=request.actual_sentiment_id
    )
    
    return await service.add_sentiment_evaluation(evaluation)


@router.get("/sentiment/labels")
async def get_sentiment_labels(
    service: SentimentService = Depends(get_sentiment_service)
) -> list[SentimentLabels]:
    """
    Get all available sentiment labels.
    
    Returns:
        List of SentimentLabels objects with id, name, and description
    """
    return await service.repo.getAllLabels()
