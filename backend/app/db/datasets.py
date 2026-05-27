import soundfile as sf
from pathlib import Path
from datasets import load_dataset, Audio
import logging
import asyncpg

logger = logging.getLogger(__name__)

AUDIO_DIR = Path("/data/audio_files")

DATASETS = [
    ("ghananlpcommunity/ghana-nlp-health-UNICEF-asr-twi", "twi"),
    ("ghananlpcommunity/ghana-nlp-health-UNICEF-asr-dagbani", "dagbani"),
    ("ghananlpcommunity/ghana-nlp-health-UNICEF-asr-ewe", "ewe"),
]


async def load_datasets_to_db(pool: asyncpg.Pool) -> None:
    """
    Load pre-transcribed samples from Hugging Face datasets and store them in the database.
    Audio files are written to persistent storage at /data/audio_files.
    """
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    async with pool.acquire() as conn:
        for dataset_name, lang in DATASETS:
            logger.info(f"Loading dataset: {dataset_name}")

            try:
                dataset = load_dataset(dataset_name, split="train")
                dataset = dataset.cast_column("audio", Audio(decode=False))
            except Exception as e:
                logger.error(f"Failed to load {dataset_name}: {e}")
                continue

            for i, row in enumerate(dataset):
                try:
                    raw_filename = row["audio_file_name"]
                    transcription = row["text"]

                    # prefix filename with language to avoid conflicts across datasets
                    filename = f"{lang}_{raw_filename}"
                    audio_path = AUDIO_DIR / filename

                    # write audio to persistent storage only if not already there
                    if not audio_path.exists():
                        # decoder = row["audio"]
                        # audio_output = decoder[:]
                        # samples = audio_output.samples.numpy()
                        # sample_rate = audio_output.sample_rate

                        # # samples shape is (channels, time) — soundfile wants (time, channels)
                        # if samples.ndim > 1:
                        #     samples = samples.T

                        # sf.write(str(audio_path), samples, sample_rate)

                        audio_bytes = row["audio"]["bytes"]

                        with open(audio_path, "wb") as f:
                            f.write(audio_bytes)
                            
                        logger.info(f"Wrote audio file: {filename}")
                    else:
                        logger.info(f"Audio already exists, skipping: {filename}")

                    # insert into db — audio_url same as filename as per your schema
                    await conn.execute(
                        """
                        INSERT INTO pre_transcribed_samples (filename, language, transcription, audio_url)
                        VALUES ($1, $2, $3, $4)
                        ON CONFLICT (filename) DO NOTHING
                        """,
                        filename,
                        lang,
                        transcription,
                        filename,
                    )

                except Exception as e:
                    logger.error(f"Failed on row {i} of {dataset_name}: {e}")
                    continue

            logger.info(f"Done loading {dataset_name}")
