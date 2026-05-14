-- +goose Up
-- +goose StatementBegin
CREATE TABLE IF NOT EXISTS models (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(255) NOT NULL,
    url         TEXT NOT NULL,
    version     VARCHAR(100) NOT NULL,
    provider    VARCHAR(255),
    description TEXT,
    created_at  TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Optional: Add an index on provider or name if you plan to filter by them frequently
CREATE INDEX IF NOT EXISTS idx_models_name ON models(name);
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP TABLE IF EXISTS models;
-- +goose StatementEnd