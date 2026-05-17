from datetime import datetime
from uuid import UUID
from pydantic import BaseModel

class TranscriptionCreate(BaseModel):
    model_id: str
    audio_file_id: UUID
    hypothesis_text: str

class Transcription(BaseModel):
    id: UUID
    model_id: str
    audio_file_id: UUID
    hypothesis_text: str
    created_at: datetime

class TranscriptionResponse(BaseModel):
    id: str
    model: str
    transcription: str
    duration_seconds: float
    audio_file_id: str

class TranscriptionEvalReq(BaseModel):
    transcription_id: UUID
    reference_text: str
    reference_word_count: int
    substitution_count: int
    deletion_count: int
    insertion_count: int

class TranscriptionEvalBatchReq(BaseModel):
    evaluations: list[TranscriptionEvalReq]

class TranscriptionEvalCreate(BaseModel):
    transcription_id: UUID
    evaluator_id: UUID
    reference_text: str
    reference_word_count: int = 0
    substitution_count: int = 0
    deletion_count: int = 0
    insertion_count: int = 0

class TranscriptionEval(BaseModel):
    id: UUID
    transcription_id: UUID
    evaluator_id: UUID
    reference_text: str
    reference_word_count: int 
    substitution_count: int 
    deletion_count : int 
    insertion_count  : int 
    evaluated_at: datetime