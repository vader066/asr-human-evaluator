-- +goose Up
-- +goose StatementBegin
CREATE TABLE IF NOT EXISTS models (
    id          VARCHAR(100) PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    version     VARCHAR(100) NOT NULL,
    provider    VARCHAR(255),
    description TEXT,
    created_at  TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO models (id, name, version, provider, description, created_at) VALUES
('khaya_api', 'Khaya-ai-api', '1.0', 'Khaya AI', 'Khaya ASR API for Twi language', NOW()),
('qwen3_base', 'Qwen/Qwen3-ASR-0.6B', '0.6B', 'Alibaba Qwen', 'Qwen3 ASR 0.6B base model', NOW()),
('qwen3_finetuned', 'ghananlpcommunity/qwen3-asr-0.6b-ghana-twi-ewe-dagbani', '0.6B', 'Alibaba Qwen / Ghanaian NLP', 'Qwen3 ASR 0.6B fine-tuned on Ghanaian languages', NOW());
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP TABLE IF EXISTS models;
-- +goose StatementEnd