## For sentiment Analysis we are to

---

### Create a goose migration file to add the following to sentiment_labels table:

LABELS = [
    "Happy", "Excited", "Proud", "Loved", "Relieved", "Grateful",
    "Sad", "Lonely", "Hopeless", "Guilty", "Ashamed",
    "Angry", "Frustrated", "Irritated",
    "Afraid", "Anxious", "Overwhelmed",
    "Confused", "Curious", "Doubtful",
    "Embarrassed", "Insecure", "Jealous", "Rejected"
]

- Secondly create a service function PredictSentiment to prompt google gemini to predict the sentiment via google gemini api and return gemini prediction response

### PredictSentiment Endpoint:

#### Create Handler function similar to transcription handler but add "language" to the request multipart form.

- get userId from context and call service function

#### Create Service Function

- accepts audio bytes, language and userId minimum
- first transcribe text with the existing transcription feature from transcription services. (Don't create, just call transcripton service's GetRandModelTrc)
- Create a utility function to call google gemini api with prompt to predict sentiment:

```yaml
For the transcribed text in <lang> below, return ONLY one of the labels below that best describes the emotional state of the speaker.

LABELS = [
"Happy", "Excited", "Proud", "Loved", "Relieved", "Grateful",
"Sad", "Lonely", "Hopeless", "Guilty", "Ashamed",
"Angry", "Frustrated", "Irritated",
"Afraid", "Anxious", "Overwhelmed",
"Confused", "Curious", "Doubtful",
"Embarrassed", "Insecure", "Jealous", "Rejected"
]

give me output in plain text in same order with each item on a new line. no empty new lines sperating items. there should be no new lines sperating text in the same item.
```

- Create repository method to get sentiment label by name to use it's id

- Create a repository method to add the sentiment prediction record to the database.

### AddSentimentEval Endpoint:

#### Create handler function. To accept body:

```json
{
  "prediction_id": "",
  "is_correct": true,
  "actual_sentiment_id": ""
}
```

- get evaluator_id as user id from auth
- construct SentimentEvalCreate and pass to service function

#### Create a service method and a repo method to add sentiment evaluaton record to table.

## Acceptance criteria:

Two working endpoints for:

1. Sentiment Analysis Prediction of an audio
2. Submission of Evaluation of a sentiment
3. Proper error handling using existing patterns in the repo.
4. Clean dependency injection implementation using existing patterns in the repo.
