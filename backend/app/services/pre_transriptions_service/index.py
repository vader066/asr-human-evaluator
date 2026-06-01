import logging
from uuid import UUID

from app.repositories.pre_transcriptions import PreTranscriptionRepository
from app.repositories.user import UserRepository
from app.schemas.pre_transcriptions import (
    PreTranscribedSampleCreate,
    TaskAssignmentCreate,
    TaskAssignment,
    PreTranscriptionEvaluationCreate,
    PreTranscriptionEvaluation,
    TaskWithSample,
    GetTasksResponse,
)
from app.utils.errors import DBError

logger = logging.getLogger(__name__)


class PreTranscriptionService:
    def __init__(self, repo: PreTranscriptionRepository, user_repo: UserRepository):
        self.repo = repo
        self.user_repo = user_repo

    # Dataset management
    async def addSamplesToDatabase(
        self, samples: list[PreTranscribedSampleCreate]
    ) -> int:
        """Add multiple samples to the database. Returns count of added samples."""
        try:
            added_count = 0
            for sample in samples:
                result = await self.repo.addPreTranscribedSample(sample)
                added_count += 1
            logger.info(f"Added {added_count} pre-transcribed samples to database")
            return added_count
        except Exception as e:
            raise DBError("Failed to add samples to database") from e

    # Task assignment
    async def assignTasksToUser(self, user_id: UUID) -> list[TaskAssignment]:
        """
        Assign unassigned tasks to a user.
        Gets up to 5 unassigned samples and creates task assignments for them.
        Prioritizes samples matching user's preferred language, defaults to 'twi'.
        """
        try:
            # Get user's preferred language, default to 'twi'
            preferred_language = await self.user_repo.getUserLanguage(user_id) or "twi"

            logger.info(f"Attempting to assign tasks in language: {preferred_language}")
            unassigned_samples = await self.repo.getUnassignedSamplesByLanguage(
                preferred_language, limit=1
            )

            if not unassigned_samples:
                logger.warning(f"No unassigned samples available for user {user_id}")
                return []

            # Create task assignments
            task_assignments = []
            for sample in unassigned_samples:
                assignment = TaskAssignmentCreate(sample_id=sample.id, user_id=user_id)
                task_assignment = await self.repo.addTaskAssignment(assignment)
                task_assignments.append(task_assignment)

            logger.info(
                f"Assigned {len(task_assignments)} tasks to user {user_id} (language: {preferred_language})"
            )
            return task_assignments
        except Exception as e:
            raise DBError(f"Failed to assign tasks to user {user_id}") from e

    async def getUserTasks(self, user_id: UUID) -> GetTasksResponse:
        """
        Get user's incomplete tasks.
        If no tasks exist, assign new ones.
        Returns tasks with their associated samples.
        """
        try:
            # Get user's incomplete tasks
            task_assignments = await self.repo.getUserIncompleteTasks(user_id)

            # If no tasks, assign new ones
            if not task_assignments:
                logger.info(
                    f"User {user_id} has no incomplete tasks, assigning new ones"
                )
                task_assignments = await self.assignTasksToUser(user_id)

            # Fetch sample data for each task
            tasks_with_samples = []
            for task in task_assignments:
                sample = await self.repo.getPreTranscribedSampleById(task.sample_id)
                tasks_with_samples.append(
                    TaskWithSample(task_id=task.id, sample=sample)
                )

            return GetTasksResponse(tasks=tasks_with_samples)
        except Exception as e:
            raise DBError(f"Failed to get tasks for user {user_id}") from e

    async def unassignUserTasks(self, user_id: UUID) -> None:
        """Delete all incomplete task assignments for a user"""
        try:
            await self.repo.unassignTasksByUser(user_id)
            logger.info(f"Unassigned all incomplete tasks for user {user_id}")
        except Exception as e:
            raise DBError(f"Failed to unassign tasks for user {user_id}") from e

    async def handleLanguagePreferenceChange(
        self, user_id: UUID, new_language: str
    ) -> list[TaskAssignment]:
        """
        When language preference changes:
        1. Check if user has incomplete tasks in different language
        2. If yes, unassign them
        3. Assign new tasks in the new language
        """
        try:
            # Get user's current incomplete tasks
            current_tasks = await self.repo.getUserIncompleteTasks(user_id)

            # Check if any task is in a different language
            tasks_need_unassignment = False
            for task in current_tasks:
                sample = await self.repo.getPreTranscribedSampleById(task.sample_id)
                if sample.language != new_language:
                    tasks_need_unassignment = True
                    break

            # Unassign if needed
            if tasks_need_unassignment:
                await self.unassignUserTasks(user_id)
                logger.info(
                    f"Unassigned tasks for user {user_id} due to language change"
                )

            # Assign new tasks in the new language
            new_tasks = await self.assignTasksToUser(user_id)
            return new_tasks
        except Exception as e:
            raise DBError(
                f"Failed to handle language preference change for user {user_id}"
            ) from e

    # Evaluation submission
    async def submitTaskEvaluation(
        self,
        task_id: int,
        user_id: UUID,
        evaluation: PreTranscriptionEvaluationCreate,
    ) -> PreTranscriptionEvaluation:
        """
        Submit an evaluation for a task.
        Marks the task as completed after successful submission.
        """
        try:
            # Get task to find sample_id
            task = await self.repo.getTaskAssignmentById(task_id)

            # Verify task belongs to the user
            if task.user_id != user_id:
                raise DBError("Unauthorized: Task does not belong to this user")

            # Add evaluation
            eval_result = await self.repo.addPreTranscriptionEvaluation(
                evaluation, task.sample_id, user_id
            )

            # Mark task as completed
            await self.repo.markTasksCompleted([task_id])

            logger.info(f"Task {task_id} evaluation submitted by user {user_id}")
            return eval_result
        except Exception as e:
            raise DBError(f"Failed to submit evaluation for task {task_id}") from e

    async def batchSubmitEvaluations(
        self,
        user_id: UUID,
        evaluations: list[tuple[int, PreTranscriptionEvaluationCreate]],
    ) -> list[PreTranscriptionEvaluation]:
        """
        Batch submit multiple evaluations for tasks.
        Marks all tasks as completed after successful submission.
        """
        try:
            task_ids = []
            eval_data_with_ids = []

            # Verify all tasks belong to the user and collect data
            for task_id, eval_data in evaluations:
                task = await self.repo.getTaskAssignmentById(task_id)
                if task.user_id != user_id:
                    raise DBError(
                        f"Unauthorized: Task {task_id} does not belong to this user"
                    )
                task_ids.append(task_id)
                eval_data_with_ids.append((eval_data, task.sample_id, user_id))

            # Add all evaluations
            results = await self.repo.batchAddEvaluations(eval_data_with_ids)

            # Mark all tasks as completed
            await self.repo.markTasksCompleted(task_ids)

            logger.info(
                f"Batch submitted {len(results)} evaluations for user {user_id}"
            )
            return results
        except Exception as e:
            raise DBError("Failed to batch submit evaluations") from e
