-- +goose Up
-- +goose StatementBegin

CREATE TABLE IF NOT EXISTS transcriptions (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_id       VARCHAR(100) NOT NULL,
    audio_file_id  UUID NOT NULL,
    hypothesis_text TEXT NOT NULL,
    created_at     TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_model 
        FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE,
    CONSTRAINT fk_audio_file 
        FOREIGN KEY (audio_file_id) REFERENCES audio_files(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transcription_evaluations (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transcription_id     UUID NOT NULL UNIQUE, -- Ensures one evaluation per transcription
    evaluator_id         UUID NOT NULL,
    reference_text       TEXT NOT NULL,
    reference_word_count INTEGER NOT NULL DEFAULT 0,
    substitution_count   INTEGER NOT NULL DEFAULT 0,
    deletion_count       INTEGER NOT NULL DEFAULT 0,
    insertion_count      INTEGER NOT NULL DEFAULT 0,
    evaluated_at         TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_transcription 
        FOREIGN KEY (transcription_id) REFERENCES transcriptions(id) ON DELETE CASCADE,
    CONSTRAINT fk_evaluator 
        FOREIGN KEY (evaluator_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes for Metric Analysis and Reporting
CREATE INDEX IF NOT EXISTS idx_transcriptions_model_id ON transcriptions(model_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_evaluated_at ON transcription_evaluations(evaluated_at);
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP TABLE IF EXISTS transcription_evaluations;
DROP TABLE IF EXISTS transcriptions;
-- +goose StatementEnd