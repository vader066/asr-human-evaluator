-- +goose Up
ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_language TEXT;

-- Add constraint to ensure valid languages
ALTER TABLE users ADD CONSTRAINT valid_language 
  CHECK (preferred_language IS NULL OR preferred_language IN ('twi', 'dagbani', 'ewe'));

-- +goose Down
ALTER TABLE users DROP CONSTRAINT IF EXISTS valid_language;
ALTER TABLE users DROP COLUMN IF EXISTS preferred_language;
