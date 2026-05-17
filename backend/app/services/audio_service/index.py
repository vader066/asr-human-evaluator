from app.repositories.audio import AudioRepository
from app.schemas.audio import AudioFileCreate, AudioFile
from app.utils.errors import DBError


class AudioService:
    def __init__(self, repo: AudioRepository):
        self.repo = repo

    async def addAudioFile(self, audioFileReq: AudioFileCreate) -> AudioFile:
        try:
            return await self.repo.addAudioFile(audioFileReq)
        except Exception as e:
            raise DBError("failed to add audio file") from e
