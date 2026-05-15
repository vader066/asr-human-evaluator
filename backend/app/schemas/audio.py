from datetime import datetime
from uuid import UUID
from pydantic import BaseModel

class AudioFileCreate(BaseModel):
    duration_seconds: float
    language: str
    uploaded_by: UUID

class AudioFile(BaseModel):
    id: UUID
    duration_seconds: float
    language: str
    uploaded_by: UUID
    uploaded_at: datetime   