from datetime import datetime
from uuid import UUID
from pydantic import BaseModel

class Transcription(BaseModel):
    id: UUID
    model_id: UUID
    audio_file_id: UUID
    hypothesis_text: str
    created_at: datetime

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