from app.core.config import settings
from app.utils.errors import BadRequestError
from google import genai


async def predict_sentiment_with_gemini(transcribed_text: str, language: str) -> str:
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
        labels = [
            "Happy", "Excited", "Proud", "Loved", "Relieved", "Grateful",
            "Sad", "Lonely", "Hopeless", "Guilty", "Ashamed",
            "Angry", "Frustrated", "Irritated",
            "Afraid", "Anxious", "Overwhelmed",
            "Confused", "Curious", "Doubtful",
            "Embarrassed", "Insecure", "Jealous", "Rejected"
        ]
        
        labels_str = "\n".join(labels)
        
        prompt = f"""For the transcribed text in {language} below, return ONLY one of the labels below that best describes the emotional state of the speaker.

LABELS = [
{labels_str}
]

Transcribed text:
{transcribed_text}

Respond with ONLY the label name, nothing else. No explanation, no extra text."""

        response = client.models.generate_content(model="gemini-3-flash-preview", contents=prompt)
        
        if not response.text:
            raise BadRequestError("Gemini API returned empty response")
        
        # Extract the label from response and clean it
        predicted_label = response.text.strip().strip('"\'')
        
        # Validate that the predicted label is one of the valid labels
        if predicted_label not in labels:
            # Try to find the label in the response (in case there's extra text)
            for label in labels:
                if label.lower() in predicted_label.lower():
                    predicted_label = label
                    break
            else:
                raise BadRequestError(f"Gemini API returned invalid sentiment label: {predicted_label}")
        
        return predicted_label
        
    except BadRequestError:
        raise
    except Exception as e:
        raise BadRequestError(f"Failed to call Gemini API: {str(e)}")
