-- +goose Up
CREATE TABLE IF NOT EXISTS pre_transcribed_samples (
    id SERIAL PRIMARY KEY,
    filename TEXT UNIQUE NOT NULL,
    language TEXT NOT NULL,
    transcription TEXT NOT NULL,
    audio_url TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pre_transcription_evaluations (
    id SERIAL PRIMARY KEY,
    sample_id INT NOT NULL REFERENCES pre_transcribed_samples(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reference_text TEXT NOT NULL,
    reference_word_count INTEGER NOT NULL DEFAULT 0,
    substitution_count INTEGER NOT NULL DEFAULT 0,
    deletion_count INTEGER NOT NULL DEFAULT 0,
    insertion_count INTEGER NOT NULL DEFAULT 0,
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(sample_id, user_id)
);

CREATE TABLE IF NOT EXISTS task_assignments (
    id SERIAL PRIMARY KEY,
    sample_id INT NOT NULL REFERENCES pre_transcribed_samples(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    completed BOOLEAN DEFAULT FALSE,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(sample_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_pre_transcribed_samples_filename ON pre_transcribed_samples(filename);
CREATE INDEX IF NOT EXISTS idx_pre_transcription_evaluations_sample_id ON pre_transcription_evaluations(sample_id);
CREATE INDEX IF NOT EXISTS idx_pre_transcription_evaluations_user_id ON pre_transcription_evaluations(user_id);
CREATE INDEX IF NOT EXISTS idx_task_assignments_user_id ON task_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_task_assignments_completed ON task_assignments(completed);
CREATE INDEX IF NOT EXISTS idx_task_assignments_user_completed ON task_assignments(user_id, completed);

-- +goose Down
DROP INDEX IF EXISTS idx_task_assignments_user_completed;
DROP INDEX IF EXISTS idx_task_assignments_completed;
DROP INDEX IF EXISTS idx_task_assignments_user_id;
DROP INDEX IF EXISTS idx_pre_transcription_evaluations_user_id;
DROP INDEX IF EXISTS idx_pre_transcription_evaluations_sample_id;
DROP INDEX IF EXISTS idx_pre_transcribed_samples_filename;
DROP TABLE IF EXISTS task_assignments;
DROP TABLE IF EXISTS pre_transcription_evaluations;
DROP TABLE IF EXISTS pre_transcribed_samples;
