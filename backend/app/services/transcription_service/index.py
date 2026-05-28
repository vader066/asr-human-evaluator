from uuid import UUID
from typing import Any
import io
import tempfile
from mutagen._file import File
import os
import logging
import subprocess
import shutil

from app.repositories.transcriptions import TranscriptionRepository
from app.services.audio_service.index import AudioService
from app.core.config import settings
import httpx

from app.schemas.transcriptions import TranscriptionCreate, TranscriptionEvalCreate, TranscriptionEval, TranscriptionResponse
from app.schemas.audio import AudioFileCreate
from app.schemas.models import ModelID, MODEL_NAMES
from app.utils.errors import DBError, BadRequestError
import random
import librosa

logger = logging.getLogger(__name__)


class TranscriptionService:
    def __init__(self, repo: TranscriptionRepository, audio_service: AudioService, qwen3_base: Any, qwen3_finetuned: Any):
        self.repo = repo
        self.audio_service = audio_service
        self.qwen3_base = qwen3_base
        self.qwen3_finetuned = qwen3_finetuned 

    async def qwen3BaseTrc(self, audio: bytes) -> str:
        model = self.qwen3_base

        # ── 1. Validate input ──────────────────────────────────────────
        logger.info(f"[qwen3] Audio received: {len(audio) if audio else 0} bytes")
        if not audio or len(audio) == 0:
            raise ValueError("qwen3_base model error: Empty audio bytes received")

        # ── 2. Check model is loaded ───────────────────────────────────
        logger.info(f"[qwen3] Model object: {type(model)} | is None: {model is None}")
        if model is None:
            raise RuntimeError("qwen3_base model error: Model is not initialized (None)")

        # ── 3. Check system backends ───────────────────────────────────
        ffmpeg_path = shutil.which("ffmpeg")
        logger.info(f"[qwen3] ffmpeg on PATH: {ffmpeg_path}")

        try:
            import audioread
            backends = audioread.available_backends()
            logger.info(f"[qwen3] audioread backends: {backends}")
        except ImportError:
            logger.warning("[qwen3] audioread not installed")

        # ── 4. Write temp file and verify ─────────────────────────────
        with tempfile.NamedTemporaryFile(delete=False, suffix='.mp3') as tmp_file:
            tmp_file.write(audio)
            tmp_path = tmp_file.name

        file_size = os.path.getsize(tmp_path)
        logger.info(f"[qwen3] Temp file: {tmp_path} | size: {file_size} bytes")
        if file_size == 0:
            os.unlink(tmp_path)
            raise ValueError("qwen3_base model error: Written temp file is 0 bytes")

        # ── 5. Probe the audio file with ffmpeg ────────────────────────
        if ffmpeg_path:
            try:
                probe = subprocess.run(
                    ["ffprobe", "-v", "error", "-show_entries",
                     "format=format_name,duration,size", "-of", "default=noprint_wrappers=1", tmp_path],
                    capture_output=True, text=True, timeout=10
                )
                logger.info(f"[qwen3] ffprobe stdout: {probe.stdout.strip()}")
                if probe.stderr:
                    logger.warning(f"[qwen3] ffprobe stderr: {probe.stderr.strip()}")
            except Exception as probe_err:
                logger.warning(f"[qwen3] ffprobe failed: {probe_err}")
        else:
            logger.warning("[qwen3] ffprobe skipped — ffmpeg not on PATH")

        # ── 6. Try librosa read as sanity check ──────────────────────
        try:
            duration = librosa.get_duration(filename=tmp_path)
            logger.info(f"[qwen3] librosa read OK | duration: {duration} seconds")
        except Exception as lr_err:
            logger.warning(f"[qwen3] librosa read failed: {lr_err.__class__.__name__}: {lr_err}")

        # ── 7. Transcribe ──────────────────────────────────────────────
        try:
            logger.info("[qwen3] Calling model.transcribe()...")
            results = model.transcribe(audio=tmp_path, language=None)
            logger.info(f"[qwen3] transcribe() returned: {type(results)} | len: {len(results) if results else 0}")

            if not results or len(results) == 0:
                raise ValueError("Qwen3ASRModel.transcribe returned empty results list")

            text = results[0].text
            logger.info(f"[qwen3] Transcription success | chars: {len(text)}")
            return text

        except Exception as inner_e:
            logger.error(
                f"[qwen3] transcribe() failed\n"
                f"  exception type : {inner_e.__class__.__name__}\n"
                f"  message        : {str(inner_e) or '(no message)'}\n"
                f"  tmp_path       : {tmp_path}\n"
                f"  file_size      : {file_size}",
                exc_info=True
            )
            raise ValueError(f"qwen3_base model error: {inner_e.__class__.__name__}: {str(inner_e) or '(no message)'}")

        finally:
            if os.path.exists(tmp_path):
                os.unlink(tmp_path)
                logger.info(f"[qwen3] Temp file cleaned up: {tmp_path}")
    
    async def qwen3FineTunedTrc(self, audio: bytes) -> str:
        model = self.qwen3_finetuned
        # Save audio bytes to temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix='.mp3') as tmp_file:
            tmp_file.write(audio)
            tmp_path = tmp_file.name
        
        try:
            try:
                # Use Qwen3ASRModel's transcribe method
                results = model.transcribe(audio=tmp_path, language=None)
                if not results or len(results) == 0:
                    raise ValueError("Qwen3ASRModel.transcribe returned empty results list")
                return results[0].text
            except Exception as inner_e:
                raise ValueError(f"qwen3_finetuned model error: {inner_e.__class__.__name__}: {str(inner_e) or '(no message)'}")
        finally:
            # Clean up temporary file
            os.unlink(tmp_path)
        
    async def KayhaTrc(self, audio_bytes: bytes) -> str:
        url = "https://translation-api.ghananlp.org/asr/v1/transcribe?language=tw"
        headers = {
            "Ocp-Apim-Subscription-Key": settings.ASR_API_KEY,
            "Content-Type": "audio/mpeg",
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.post(url, content=audio_bytes, headers=headers)
        except httpx.ReadTimeout:
            raise BadRequestError("Audio transcription took too long. Please record again with clearer speech.")
        except httpx.RequestError as e:
            raise BadRequestError(f"Failed to transcribe audio: {str(e)}")
        
        if response.status_code != 200:
            raise ValueError(f"Khaya API returned status {response.status_code}: {response.text}")
        
        try:
            return response.json()
        except Exception as json_e:
            raise ValueError(f"Failed to parse Khaya API response as JSON: {json_e.__class__.__name__}: {str(json_e) or '(no message)'}")
    
    def pick_model(self) -> ModelID:
      return random.choice(MODEL_NAMES)
    
    def _getAudioDuration(self, audio: bytes) -> float:
        """Extract audio duration in seconds from bytes."""
            # Log the magic bytes to identify real format
        magic = audio[:12].hex()
        logger.info(f"[duration] audio size: {len(audio)} bytes | magic: {magic}")

        # Known magic byte signatures
        sigs = {
            "fffb": "mp3", "fff3": "mp3", "fff2": "mp3",
            "494433": "mp3 (ID3 tag)",
            "52494646": "wav (RIFF)",
            "4f676753": "ogg",
            "1a45dfa3": "webm",
            "664c6143": "flac",
            "000000": "possibly m4a/mp4",
        }
        detected = next((v for k, v in sigs.items() if magic.startswith(k)), "unknown")
        logger.info(f"[duration] detected format by magic bytes: {detected}")

        # Give mutagen a filename hint
        buf = io.BytesIO(audio)
        buf.name = "audio.mp3"  # hint helps mutagen pick the right parser

        audio_file = File(buf)
        logger.info(f"[duration] mutagen result: {audio_file}")
        if audio_file is None:
            raise ValueError("Could not determine audio duration: unrecognised format")
        return audio_file.info.length  # seconds as float
    
    
    # Get transcription of a random model and store transcription and audio records in the database
    async def GetRandModelTrc(self, audio: bytes, user_id: UUID) -> TranscriptionResponse:
        # TEMP_DEBUG_ONLY: Force use of qwen3_base model for logging
        model = "qwen3_base"  # TEMP: was self.pick_model()

        #make transcription from chosen model
        transcription: str
        try:
            if model == "khaya_api":
                transcription = await self.KayhaTrc(audio)
            elif model == "qwen3_base":
                transcription = await self.qwen3BaseTrc(audio)
            elif model == "qwen3_finetuned":
                transcription = await self.qwen3FineTunedTrc(audio)
            else:
                raise ValueError("Invalid model selected")

        except Exception as e:
            raise BadRequestError(f"Failed to transcribe audio: {str(e)}")
        
        # Extract audio duration from bytes
        duration_seconds = self._getAudioDuration(audio)
        
        # Create audio file record
        try:
            audioFile = AudioFileCreate(
                duration_seconds=duration_seconds,
                language="tw",  # Based on Khaya API endpoint
                uploaded_by=user_id
            )
            audio_file = await self.audio_service.addAudioFile(audioFile)
        except Exception as e:
            raise DBError(f"Failed to create audio record: {str(e)}") from e
        
        # Create transcription record
        try:
            transcription_create = TranscriptionCreate(
                model_id=model,
                audio_file_id=audio_file.id,
                hypothesis_text=transcription
            )
            transcription_record = await self.repo.addTranscription(transcription_create)
        except Exception as e:
            raise DBError(f"Failed to create transcription record: {str(e)}") from e
        
        # Return transcription with metadata
        return TranscriptionResponse(
            id=str(transcription_record.id),
            model=model,
            transcription=transcription,
            duration_seconds=duration_seconds,
            audio_file_id=str(audio_file.id)
        )            

    # Records a transcription evaluation submitted by an evaluator
    async def AddTrcEval(self, evaluation: TranscriptionEvalCreate) -> TranscriptionEval:
        try:
            return await self.repo.addEvaluation(evaluation)
        except Exception as e:
            raise DBError(f"Failed to add transcription evaluation: {str(e)}") from e
        