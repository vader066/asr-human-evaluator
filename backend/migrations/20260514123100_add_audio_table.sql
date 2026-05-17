-- +goose Up
-- +goose StatementBegin
CREATE TABLE IF NOT EXISTS audio_files (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    duration_seconds NUMERIC(6, 2) NOT NULL CHECK (duration_seconds >= 0 AND duration_seconds <= 30),
    language         VARCHAR(50) NOT NULL,
    uploaded_by      UUID NOT NULL,
    uploaded_at      TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    -- Foreign Key Constraint
    CONSTRAINT fk_user 
        FOREIGN KEY (uploaded_by) 
        REFERENCES users(id) 
        ON DELETE CASCADE
);

-- Indexing for performance on foreign keys and language filtering
CREATE INDEX IF NOT EXISTS idx_audio_files_uploaded_by ON audio_files(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_audio_files_language ON audio_files(language);
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP TABLE IF EXISTS audio_files;
-- +goose StatementEnd