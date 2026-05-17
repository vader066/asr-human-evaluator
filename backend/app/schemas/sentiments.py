from datetime import datetime
from uuid import UUID
from pydantic import BaseModel

class SentimentLabels(BaseModel):
    id: UUID
    name: str
    description: str

class SentimentPredictionCreate(BaseModel):
    transcription_id: UUID
    model_id: str
    predicted_sentiment_id: UUID #id of the sentiment label predicted by the model

class SentimentPrediction(BaseModel):
    id: UUID
    transcription_id: UUID
    model_id: str
    predicted_sentiment_id: UUID #id of the sentiment label predicted by the model
    created_at: datetime

class SentimentEval(BaseModel):
    id: UUID
    prediction_id: UUID
    evaluator_id: UUID
    is_correct: bool
    actual_sentiment_id: UUID 
    evaluated_at: datetime

class SentimentEvalCreate(BaseModel):
    prediction_id: UUID
    evaluator_id: UUID
    is_correct: bool
    actual_sentiment_id: UUID 
