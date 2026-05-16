from uuid import UUID
from app.core.config import settings
from app.utils.errors import BadRequestError
from google import genai


from app.repositories.sentiment import SentimentRepository
from app.services.transcription_service.index import TranscriptionService
from app.schemas.sentiments import (
    SentimentPredictionCreate,
    SentimentPrediction,
    SentimentEvalCreate,
    SentimentEval,
)
from app.utils.errors import DBError, BadRequestError


class SentimentService:
    def __init__(
        self, repo: SentimentRepository, transcription_service: TranscriptionService
    ):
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
            transcription_response = await self.transcription_service.GetRandModelTrc(
                audio, user_id
            )
            transcribed_text = transcription_response.transcription
            transcription_id = UUID(transcription_response.id)
            actual_model_id = transcription_response.model

        except BadRequestError:
            raise
        except Exception as e:
            raise BadRequestError(f"Failed to transcribe audio: {str(e)}")

        try:
            # Step 2: Predict sentiment using Gemini API
            predicted_label_name = await self.predict_sentiment_with_gemini(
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
                predicted_sentiment_id=predicted_sentiment_id,
            )
            prediction = await self.repo.addPrediction(prediction_create)

        except Exception as e:
            raise DBError(f"Failed to create sentiment prediction record: {str(e)}")

        return prediction

    async def add_sentiment_evaluation(
        self, evaluation: SentimentEvalCreate
    ) -> SentimentEval:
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

    async def predict_sentiment_with_gemini(
        self, transcribed_text: str, language: str
    ) -> str:
        """
        Call Google Gemini API to predict sentiment from transcribed text.

        Args:
            transcribed_text: The transcribed audio text
            language: The language of the text (e.g., "Twi", "English")

        Returns:
            The predicted sentiment label as a string

        Raises:
            BadRequestError: If the API call fails or returns invalid response
        """
        try:
            client = genai.Client(api_key=settings.GEMINI_API_KEY)

            # Create the prompt as specified
            # We have to fetch the labels from the db instead
            labels = [
                "Happy",
                "Excited",
                "Proud",
                "Loved",
                "Relieved",
                "Grateful",
                "Sad",
                "Lonely",
                "Hopeless",
                "Guilty",
                "Ashamed",
                "Angry",
                "Frustrated",
                "Irritated",
                "Afraid",
                "Anxious",
                "Overwhelmed",
                "Confused",
                "Curious",
                "Doubtful",
                "Embarrassed",
                "Insecure",
                "Jealous",
                "Rejected",
            ]

            labels_str = "\n".join(labels)

            prompt = f"""For the transcribed text in {language} below, return ONLY one of the labels below that best describes the emotional state of the speaker.

            LABELS = [
            {labels_str}
            ]

            Transcribed text:
            {transcribed_text}

            Respond with ONLY the label name, nothing else. No explanation, no extra text."""

            response = client.models.generate_content(
                model="gemini-3-flash-preview", contents=prompt
            )

            if not response.text:
                raise BadRequestError("Gemini API returned empty response")

            # Extract the label from response and clean it
            predicted_label = response.text.strip().strip("\"'")

            # Validate that the predicted label is one of the valid labels
            if predicted_label not in labels:
                # Try to find the label in the response (in case there's extra text)
                for label in labels:
                    if label.lower() in predicted_label.lower():
                        predicted_label = label
                        break
                else:
                    raise BadRequestError(
                        f"Gemini API returned invalid sentiment label: {predicted_label}"
                    )

            return predicted_label

        except BadRequestError:
            raise
        except Exception as e:
            raise BadRequestError(f"Failed to call Gemini API: {str(e)}")
