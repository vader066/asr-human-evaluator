from fastapi import APIRouter, Depends
from app.api.dependencies import getCurrentUser, get_pre_transcription_service
from app.schemas.auth import UserContext
from app.schemas.pre_transcriptions import (
    PreTranscriptionEvaluationBatchReq,
    GetTasksResponse,
    PreTranscriptionEvaluation,
)
from app.services.pre_transriptions_service.index import PreTranscriptionService

router = APIRouter()


@router.get("/pre-transcriptions/tasks", response_model=GetTasksResponse)
async def get_tasks(
    user: UserContext = Depends(getCurrentUser),
    service: PreTranscriptionService = Depends(get_pre_transcription_service),
):
    """
    Get user's assigned tasks with samples.
    If no tasks exist, automatically assign new ones.
    """
    return await service.getUserTasks(user.id)


@router.post("/pre-transcriptions/evaluate", response_model=list[PreTranscriptionEvaluation])
async def submit_evaluation(
    req: PreTranscriptionEvaluationBatchReq,
    user: UserContext = Depends(getCurrentUser),
    service: PreTranscriptionService = Depends(get_pre_transcription_service),
):
    """
    Submit evaluations for multiple tasks in batch.
    Marks the tasks as completed after successful submission.
    """
    results = []
    for evaluation in req.evaluations:
        result = await service.submitTaskEvaluation(evaluation.task_id, user.id, evaluation)
        results.append(result)
    return results
