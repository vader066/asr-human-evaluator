# Abstract

We are updating the frontend after major changes to the backend. The current frontend_v2 was designed as a demo. The app backend is mostly complete now
Description of the app:
The application's function is to provide a beautiful UI and fast UX for evaluators to evaluate the transcription and sentiment analysis of 3 models and compare them.

# Tasks

## Implementation:

The app has 3 modules:

### 1. Live Transcription Evaluation:

#### Description:

Already present in demo (but not updated after backend changes), this module allows the user to record an audio and send to the backend asr model for transcription. Transcription information is sent back and the user
evaluates the accuracy of the transcription (wrong words, insertions, deletions) and submits the evaluation to the backend.

#### Work needed:

1. Update the endpoints called for transcription (It has changed).
2. Integrate the evaluation endpoint for the submit button.

### 2. Sentiment Analysis Evaluation:

#### Description:

Not present in the demo, this module will allow the user to record and audio and send to the backend for sentiment prediction. The backend sends back sentiment prediction info, and the user evaluates it by, clicking correct or wrong, and selecting the correct sentiment, from a list of sentiments gotten from the db, if prediction was wrong.

#### Work needed:

1. Create Page and implement ui and ux that go along with the existing theme of the app.
2. Complete Endpoint integrations to support a full functional model as described.

### 3. PreRecorded and PreTranscribed Samples Evaluation:

#### Description:

A mock is present in the demo under the samples page. This module should allow the user to self assign and fetch tasks (by simple click of a button for next tasks). The tasks in include a prerecorded audio, and it's transcription. The user then listens and evaluates the accuracy of the transcription (wrong words, insertions, deletions) and submits the evaluation to the backend.

#### Work needed:

1. Audio is no longer present in public but pulled dynamically from the tasks. the audio url is constructed from filename as served by the backend {BASEURL/audio/filename}.
2. A new button and endpoint integration to get next tasks.
3. endpoint integration to submit tasks

## Resources

All endpoints needed are present in the openapi.yaml file in the backend directory along with their description and categorised by the services that map directly to the FE modules.
If libraries are need for something do not interrupt, keep a list of libraries to be installed manually by me after

## NOTE:

All patterns should follow service function -> tanstack query hook -> hook call in component with error handling, and toast behaviour.
Write clean code using existing patterns and focus on reusability and organisation, so things can be easily found, updated and debugged
