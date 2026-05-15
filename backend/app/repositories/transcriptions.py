import asyncpg
from app.schemas.transcriptions import TranscriptionCreate, Transcription, TranscriptionEvalCreate, TranscriptionEval
from app.utils.index import mapRecord
from typing import cast


class TranscriptionRepository:
    def __init__(self, conn: asyncpg.Connection):
        self.conn = conn

    # creates a new transcription record in the database
    async def addTranscription(self, transcriptionReq: TranscriptionCreate) -> Transcription:
        row = await self.conn.fetchrow(
            "INSERT INTO transcriptions (model_id, audio_file_id, hypothesis_text, created_at) VALUES ($1, $2, $3, NOW()) RETURNING *",
            transcriptionReq.model_id,
            transcriptionReq.audio_file_id,
            transcriptionReq.hypothesis_text
        )
        if row is None:
            raise ValueError("Insert failed")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, Transcription)

    # creates a new transcription evaluation record in the database
    async def addEvaluation(self, evaluationReq: TranscriptionEvalCreate) -> TranscriptionEval:
        row = await self.conn.fetchrow(
            "INSERT INTO transcription_evaluations (transcription_id, evaluator_id, reference_text, reference_word_count, substitution_count, deletion_count, insertion_count, evaluated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) RETURNING *",
            evaluationReq.transcription_id,
            evaluationReq.evaluator_id,
            evaluationReq.reference_text,
            evaluationReq.reference_word_count,
            evaluationReq.substitution_count,
            evaluationReq.deletion_count,
            evaluationReq.insertion_count
        )
        if row is None:
            raise ValueError("Insert failed")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, TranscriptionEval)