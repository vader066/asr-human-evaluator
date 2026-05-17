import asyncpg
from app.schemas.audio import AudioFileCreate, AudioFile
from app.utils.index import mapRecord
from typing import cast


class AudioRepository:
    def __init__(self, conn: asyncpg.Connection):
        self.conn = conn

    # creates a new audio file record in the database
    async def addAudioFile(self, audioFileReq: AudioFileCreate) -> AudioFile:
        row = await self.conn.fetchrow(
            "INSERT INTO audio_files (duration_seconds, language, uploaded_by, uploaded_at) VALUES ($1, $2, $3, NOW()) RETURNING *",
            audioFileReq.duration_seconds,
            audioFileReq.language,
            audioFileReq.uploaded_by
        )
        if row is None:
            raise ValueError("Insert failed")
        
        row = cast(asyncpg.Record, row)
        return mapRecord(row, AudioFile)
