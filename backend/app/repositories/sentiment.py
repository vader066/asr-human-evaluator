import asyncpg
from app.schemas.sentiments import (
    SentimentPredictionCreate,
    SentimentPrediction,
    SentimentEvalCreate,
    SentimentEval,
    SentimentLabels,
)
from app.utils.index import mapRecord
from typing import cast
from uuid import UUID


class SentimentRepository:
    def __init__(self, conn: asyncpg.Connection):
        self.conn = conn

    # Get sentiment label by name
    async def getLabelByName(self, name: str) -> SentimentLabels:
        row = await self.conn.fetchrow(
            "SELECT * FROM sentiment_labels WHERE name = $1",
            name
        )
        if row is None:
            raise ValueError(f"Sentiment label '{name}' not found")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, SentimentLabels)

    # Get sentiment label by ID
    async def getLabelById(self, label_id: UUID) -> SentimentLabels:
        row = await self.conn.fetchrow(
            "SELECT * FROM sentiment_labels WHERE id = $1",
            label_id
        )
        if row is None:
            raise ValueError(f"Sentiment label with ID '{label_id}' not found")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, SentimentLabels)

    # Get all sentiment labels
    async def getAllLabels(self) -> list[SentimentLabels]:
        rows = await self.conn.fetch("SELECT * FROM sentiment_labels ORDER BY name")
        return [mapRecord(row, SentimentLabels) for row in rows]

    # Create a new sentiment prediction record in the database
    async def addPrediction(self, predictionReq: SentimentPredictionCreate) -> SentimentPrediction:
        row = await self.conn.fetchrow(
            "INSERT INTO sentiment_predictions (transcription_id, model_id, predicted_sentiment_id, created_at) VALUES ($1, $2, $3, NOW()) RETURNING *",
            predictionReq.transcription_id,
            predictionReq.model_id,
            predictionReq.predicted_sentiment_id
        )
        if row is None:
            raise ValueError("Insert failed")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, SentimentPrediction)

    # Create a new sentiment evaluation record in the database
    async def addEvaluation(self, evaluationReq: SentimentEvalCreate) -> SentimentEval:
        row = await self.conn.fetchrow(
            "INSERT INTO sentiment_evaluations (prediction_id, evaluator_id, is_correct, actual_sentiment_id, evaluated_at) VALUES ($1, $2, $3, $4, NOW()) RETURNING *",
            evaluationReq.prediction_id,
            evaluationReq.evaluator_id,
            evaluationReq.is_correct,
            evaluationReq.actual_sentiment_id
        )
        if row is None:
            raise ValueError("Insert failed")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, SentimentEval)
