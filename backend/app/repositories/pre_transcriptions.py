import asyncpg
from typing import cast
from uuid import UUID
from app.schemas.pre_transcriptions import (
    PreTranscribedSampleCreate,
    PreTranscribedSample,
    TaskAssignmentCreate,
    TaskAssignment,
    PreTranscriptionEvaluationCreate,
    PreTranscriptionEvaluation,
)
from app.utils.index import mapRecord


class PreTranscriptionRepository:
    def __init__(self, conn: asyncpg.Connection):
        self.conn = conn

    # Pre-transcribed samples
    async def addPreTranscribedSample(
        self, sample: PreTranscribedSampleCreate
    ) -> PreTranscribedSample:
        """Add a new pre-transcribed sample to the database"""
        row = await self.conn.fetchrow(
            """
            INSERT INTO pre_transcribed_samples (filename, transcription, audio_url)
            VALUES ($1, $2, $3)
            ON CONFLICT (filename) DO NOTHING
            RETURNING *
            """,
            sample.filename,
            sample.transcription,
            sample.audio_url,
        )
        if row is None:
            # If conflict, fetch existing
            row = await self.conn.fetchrow(
                "SELECT * FROM pre_transcribed_samples WHERE filename = $1",
                sample.filename,
            )
        if row is None:
            raise ValueError("Failed to add or fetch sample")
        row = cast(asyncpg.Record, row)
        return mapRecord(row, PreTranscribedSample)

    async def getPreTranscribedSampleById(self, sample_id: int) -> PreTranscribedSample:
        """Get a pre-transcribed sample by ID"""
        row = await self.conn.fetchrow(
            "SELECT * FROM pre_transcribed_samples WHERE id = $1", sample_id
        )
        if row is None:
            raise ValueError(f"Sample {sample_id} not found")
        row = cast(asyncpg.Record, row)
        return mapRecord(row, PreTranscribedSample)

    async def getUnassignedSamples(self, limit: int = 5) -> list[PreTranscribedSample]:
        """Get samples that haven't been assigned to any user yet"""
        rows = await self.conn.fetch(
            """
            SELECT DISTINCT ps.* FROM pre_transcribed_samples ps
            WHERE ps.id NOT IN (SELECT sample_id FROM task_assignments)
            LIMIT $1
            """,
            limit,
        )
        return [
            mapRecord(cast(asyncpg.Record, row), PreTranscribedSample) for row in rows
        ]

    async def getUnassignedSamplesByLanguage(
        self, language: str, limit: int = 5
    ) -> list[PreTranscribedSample]:
        """Get unassigned samples filtered by language"""
        rows = await self.conn.fetch(
            """
            SELECT DISTINCT ps.* FROM pre_transcribed_samples ps
            WHERE ps.id NOT IN (SELECT sample_id FROM task_assignments)
            AND ps.language = $1
            LIMIT $2
            """,
            language,
            limit,
        )
        return [
            mapRecord(cast(asyncpg.Record, row), PreTranscribedSample) for row in rows
        ]

    async def countUnassignedSamples(self) -> int:
        """Count the number of unassigned samples"""
        result = await self.conn.fetchval("""
            SELECT COUNT(DISTINCT ps.id) FROM pre_transcribed_samples ps
            WHERE ps.id NOT IN (SELECT sample_id FROM task_assignments)
            """)
        return result or 0

    # Task assignments
    async def addTaskAssignment(
        self, assignment: TaskAssignmentCreate
    ) -> TaskAssignment:
        """Create a task assignment for a user"""
        row = await self.conn.fetchrow(
            """
            INSERT INTO task_assignments (sample_id, user_id, completed)
            VALUES ($1, $2, FALSE)
            RETURNING *
            """,
            assignment.sample_id,
            assignment.user_id,
        )
        if row is None:
            raise ValueError("Failed to create task assignment")
        row = cast(asyncpg.Record, row)
        return mapRecord(row, TaskAssignment)

    async def getTaskAssignmentById(self, task_id: int) -> TaskAssignment:
        """Get a task assignment by ID"""
        row = await self.conn.fetchrow(
            "SELECT * FROM task_assignments WHERE id = $1", task_id
        )
        if row is None:
            raise ValueError(f"Task {task_id} not found")
        row = cast(asyncpg.Record, row)
        return mapRecord(row, TaskAssignment)

    async def getUserIncompleteTasks(self, user_id: UUID) -> list[TaskAssignment]:
        """Get all incomplete tasks assigned to a user"""
        rows = await self.conn.fetch(
            """
            SELECT * FROM task_assignments
            WHERE user_id = $1 AND completed = FALSE
            ORDER BY assigned_at ASC
            """,
            user_id,
        )
        return [mapRecord(cast(asyncpg.Record, row), TaskAssignment) for row in rows]

    async def markTasksCompleted(self, task_ids: list[int]) -> None:
        """Mark multiple tasks as completed"""
        if not task_ids:
            return

        placeholders = ",".join(f"${i+1}" for i in range(len(task_ids)))
        await self.conn.execute(
            f"UPDATE task_assignments SET completed = TRUE WHERE id IN ({placeholders})",
            *task_ids,
        )

    async def unassignTasksByUser(self, user_id: UUID) -> None:
        """Delete all incomplete task assignments for a user"""
        await self.conn.execute(
            """
            DELETE FROM task_assignments
            WHERE user_id = $1 AND completed = FALSE
            """,
            user_id,
        )

    # Pre-transcription evaluations
    async def addPreTranscriptionEvaluation(
        self,
        evaluation: PreTranscriptionEvaluationCreate,
        sample_id: int,
        user_id: UUID,
    ) -> PreTranscriptionEvaluation:
        """Add a pre-transcription evaluation"""
        row = await self.conn.fetchrow(
            """
            INSERT INTO pre_transcription_evaluations 
            (sample_id, user_id, reference_text, reference_word_count, 
             substitution_count, deletion_count, insertion_count)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (sample_id, user_id) DO UPDATE SET
                reference_text = $3,
                reference_word_count = $4,
                substitution_count = $5,
                deletion_count = $6,
                insertion_count = $7,
                submitted_at = NOW()
            RETURNING *
            """,
            sample_id,
            user_id,
            evaluation.reference_text,
            evaluation.reference_word_count,
            evaluation.substitution_count,
            evaluation.deletion_count,
            evaluation.insertion_count,
        )
        if row is None:
            raise ValueError("Failed to add evaluation")
        row = cast(asyncpg.Record, row)
        return mapRecord(row, PreTranscriptionEvaluation)

    async def batchAddEvaluations(
        self, evaluations: list[tuple[PreTranscriptionEvaluationCreate, int, UUID]]
    ) -> list[PreTranscriptionEvaluation]:
        """Batch add multiple evaluations"""
        results = []
        for eval_data, sample_id, user_id in evaluations:
            result = await self.addPreTranscriptionEvaluation(
                eval_data, sample_id, user_id
            )
            results.append(result)
        return results
