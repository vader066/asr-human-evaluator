## Summary
- This service supports the evaluation of pre recorded and pre transcribed samples (Not to be confused with the already existing transcription service for live transcriptions).
- The data is pulled from a Hugging Face dataset and inserted into the db to serve as data to be evaluated by the users.
- There a multiple datasets in different languages on HF for our application.
- Read full document before you start to properly index the db

## Approach

### DB Migrations
create an idempotent goose database migration file to add the following tables
```sql
CREATE TABLE pre_transcribed_samples (
    id SERIAL PRIMARY KEY,
    filename TEXT UNIQUE,
    transcription TEXT,
    audio_url TEXT
);

CREATE TABLE pre_transcription_evaluations (
    id SERIAL PRIMARY KEY,
    sample_id INT REFERENCES pre_transcribed_samples(id),
    user_id INT REFERENCES users(id),
    reference_text       TEXT NOT NULL,
    reference_word_count INTEGER NOT NULL DEFAULT 0,
    substitution_count   INTEGER NOT NULL DEFAULT 0,
    deletion_count       INTEGER NOT NULL DEFAULT 0,
    insertion_count      INTEGER NOT NULL DEFAULT 0,
    submitted_at TIMESTAMPTZ,
    UNIQUE(sample_id, user_id)  -- one evaluation per user per audio
);

CREATE TABLE task_assignments (
    id SERIAL PRIMARY KEY,
    sample_id INT REFERENCES pre_transcribed_samples(id),
    user_id INT REFERENCES users(id),
    completed BOOLEAN DEFAULT FALSE,
    UNIQUE(sample_id, user_id)
);
```

### In app lifespan, Pull and store Datasets in DB 
- In app lifespan download dataset with the dataset library.
- Create a service function and a repository function using exisiting patterns in the code base to add the data to the database:
Example: (Note: This is just the idea [ON conflict approach for idempotent behaviour], the table and column names are inaccurate and query should not be done directly but wrapped in service and repo funcitons with proper informative error handling)
```py
from datasets import load_dataset

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await create_pool()

    # Load dataset from HF once at startup
    dataset = load_dataset("ghananlpcommunity/your-dataset-name", split="train")
    
    # Store each row into your database if not already there
    async with app.state.pool.acquire() as conn:
        for row in dataset:
            await conn.execute("""
                INSERT INTO audio_samples (filename, transcription, audio_url)
                VALUES ($1, $2, $3)
                ON CONFLICT (filename) DO NOTHING
            """, row["filename"], row["transcription"], row["audio"]["path"])

    yield
    await app.state.pool.close()
``` 
### GetTasks Endpoint
- In this endpoint we query task assignments table for the user's assigned tasks which are incomplete and return the samples for all those tasks if any.
- If they have no tasks, we assign them tasks with the <AssignTask> function and return the samples of those tasks if successful.

(Note: All db queries should be wrapped around dumb repository functions and be designed for reusability where they apply) 

#### <AssignTasks> service Function:
- In this function we query fetch pre_transcribed_samples table for samples that have not yet been assigned (are not present in task assignments). We get 5 or less (if there is less than 5 left)
- We insert them into the task assignment table with the user's id and return the samples


### SubmitTaskEvaluation Endpoint
- In this endpoint we batch add the pre transcription evaluations to their tables.
- We batch update the tasks to completed
- body: 
```json
{
  "task_id": "",
  "reference_text": "",
  "reference_word_count": 6,
  "substitution_count": 6,
  "deletion_count": 5,
  "insertion_count": 4,
}

```


## Updates:
datasets:
1. ghananlpcommunity/ghana-nlp-health-UNICEF-asr-twi
2. ghananlpcommunity/ghana-nlp-health-UNICEF-asr-dagbani
3. ghananlpcommunity/ghana-nlp-health-UNICEF-asr-ewe

dataset columns:
- audio (AudioDecoder)
- text (str)
- audio_file_name (str)

Use Hugging Face persistent Storage:

- write audio files to HF persistent storage and store only filename in the db. we also assign filename as value for audio_url but we will not use this column. we wil use the filename column

(example: In this case we can use this as is and have a separate intelligent repository function like below exactly)
```py
import soundfile as sf
from pathlib import Path
from datasets import load_dataset
import logging

logger = logging.getLogger(__name__)

AUDIO_DIR = Path("/data/audio_files")

DATASETS = [
    ("ghananlpcommunity/ghana-nlp-health-UNICEF-asr-twi", "twi"),
    ("ghananlpcommunity/ghana-nlp-health-UNICEF-asr-dagbani", "dagbani"),
    ("ghananlpcommunity/ghana-nlp-health-UNICEF-asr-ewe", "ewe"),
]


async def load_datasets_to_db(pool):
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    async with pool.acquire() as conn:
        for dataset_name, lang in DATASETS:
            logger.info(f"Loading dataset: {dataset_name}")

            try:
                dataset = load_dataset(dataset_name, split="train")
            except Exception as e:
                logger.error(f"Failed to load {dataset_name}: {e}")
                continue

            for i, row in enumerate(dataset):
                try:
                    raw_filename = row["audio_file_name"]
                    transcription = row["text"]

                    # prefix filename with language to avoid conflicts across datasets
                    # e.g. all three datasets may have "row_0.wav"
                    filename = f"{lang}_{raw_filename}"
                    audio_path = AUDIO_DIR / filename

                    # write audio to persistent storage only if not already there
                    if not audio_path.exists():
                        decoder = row["audio"]
                        audio_output = decoder[:]
                        samples = audio_output.samples.numpy()
                        sample_rate = audio_output.sample_rate

                        # samples shape is (channels, time) — soundfile wants (time, channels)
                        if samples.ndim > 1:
                            samples = samples.T

                        sf.write(str(audio_path), samples, sample_rate)
                        logger.info(f"Wrote audio file: {filename}")
                    else:
                        logger.info(f"Audio already exists, skipping: {filename}")

                    # insert into db — audio_url same as filename as per your schema
                    await conn.execute("""
                        INSERT INTO pre_transcribed_samples (filename, transcription, audio_url)
                        VALUES ($1, $2, $3)
                        ON CONFLICT (filename) DO NOTHING
                    """, filename, transcription, filename)

                except Exception as e:
                    logger.error(f"Failed on row {i} of {dataset_name}: {e}")
                    continue

            logger.info(f"Done loading {dataset_name}")
```
- in main.py
```py
from app.db.datasets import load_datasets_to_db

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await create_pool()

    await load_datasets_to_db(app.state.pool)

    # load models...

    yield

    await app.state.pool.close()
```
- mount  /data/audio_files:
```py
app.mount("/audio", StaticFiles(directory="/data/audio_files"), name="audio")
app.mount("/", StaticFiles(directory=FRONTEND_DIST), name="frontend")  # always last
```
- update the rest of the services accordingly to send filname to the client (which will construct the url)
