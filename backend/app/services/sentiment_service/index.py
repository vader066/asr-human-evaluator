from uuid import UUID

from app.repositories.sentiment import SentimentRepository
from app.services.transcription_service.index import TranscriptionService
from app.schemas.sentiments import (
    SentimentPredictionCreate,
    SentimentPrediction,
    SentimentEvalCreate,
    SentimentEval,
)
from app.utils.errors import DBError, BadRequestError
from app.utils.gemini import predict_sentiment_with_gemini


class SentimentService:
    def __init__(self, repo: SentimentRepository, transcription_service: TranscriptionService):
        self.repo = repo
        self.transcription_service = transcription_service

    async def predict_sentiment(
        self, audio: bytes, language: str, user_id: UUID, model_id: str
    ) -> SentimentPrediction:
        """
        Predict sentiment from audio file.
        
        Args:
            audio: Audio file bytes
            language: Language code (e.g., "Twi", "English")
            user_id: ID of the user uploading the audio
            model_id: ID of the transcription model to use
        
        Returns:
            SentimentPrediction object
        
        Raises:
            BadRequestError: If audio transcription or sentiment prediction fails
            DBError: If database operations fail
        """
        try:
            # Step 1: Transcribe audio using transcription service
            transcription_response = await self.transcription_service.GetRandModelTrc(audio, user_id)
            transcribed_text = transcription_response.transcription
            transcription_id = UUID(transcription_response.id)
            actual_model_id = transcription_response.model
            
        except BadRequestError:
            raise
        except Exception as e:
            raise BadRequestError(f"Failed to transcribe audio: {str(e)}")

        try:
            # Step 2: Predict sentiment using Gemini API
            predicted_label_name = await predict_sentiment_with_gemini(
                transcribed_text, language
            )
            
        except BadRequestError:
            raise
        except Exception as e:
            raise BadRequestError(f"Failed to predict sentiment: {str(e)}")

        try:
            # Step 3: Get sentiment label ID from database
            sentiment_label = await self.repo.getLabelByName(predicted_label_name)
            predicted_sentiment_id = sentiment_label.id
            
        except ValueError as e:
            raise BadRequestError(f"Invalid sentiment label from prediction: {str(e)}")
        except Exception as e:
            raise DBError(f"Failed to fetch sentiment label: {str(e)}")

        try:
            # Step 4: Store prediction in database
            prediction_create = SentimentPredictionCreate(
                transcription_id=transcription_id,
                model_id=actual_model_id,
                predicted_sentiment_id=predicted_sentiment_id
            )
            prediction = await self.repo.addPrediction(prediction_create)
            
        except Exception as e:
            raise DBError(f"Failed to create sentiment prediction record: {str(e)}")

        return prediction

    async def add_sentiment_evaluation(self, evaluation: SentimentEvalCreate) -> SentimentEval:
        """
        Record a sentiment evaluation from an evaluator.
        
        Args:
            evaluation: SentimentEvalCreate object containing prediction_id, evaluator_id, 
                       is_correct, and actual_sentiment_id
        
        Returns:
            SentimentEval object
        
        Raises:
            DBError: If database operation fails
        """
        try:
            return await self.repo.addEvaluation(evaluation)
        except Exception as e:
            raise DBError(f"Failed to add sentiment evaluation: {str(e)}")
