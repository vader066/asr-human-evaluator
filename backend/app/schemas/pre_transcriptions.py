from datetime import datetime
from uuid import UUID
from pydantic import BaseModel


class PreTranscribedSampleCreate(BaseModel):
    filename: str
    language: str
    transcription: str
    audio_url: str


class PreTranscribedSample(BaseModel):
    id: int
    filename: str
    language: str
    transcription: str
    audio_url: str
    created_at: datetime


class TaskAssignmentCreate(BaseModel):
    sample_id: int
    user_id: UUID


class TaskAssignment(BaseModel):
    id: int
    sample_id: int
    user_id: UUID
    completed: bool
    assigned_at: datetime


class PreTranscriptionEvaluationCreate(BaseModel):
    task_id: int
    reference_text: str
    reference_word_count: int
    substitution_count: int
    deletion_count: int
    insertion_count: int


class PreTranscriptionEvaluationBatchReq(BaseModel):
    evaluations: list[PreTranscriptionEvaluationCreate]


class PreTranscriptionEvaluation(BaseModel):
    id: int
    sample_id: int
    user_id: UUID
    reference_text: str
    reference_word_count: int
    substitution_count: int
    deletion_count: int
    insertion_count: int
    submitted_at: datetime


class TaskWithSample(BaseModel):
    task_id: int
    sample: PreTranscribedSample


class GetTasksResponse(BaseModel):
    tasks: list[TaskWithSample]
