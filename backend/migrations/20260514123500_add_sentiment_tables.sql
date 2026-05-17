-- +goose Up
-- +goose StatementBegin

CREATE TABLE IF NOT EXISTS sentiment_labels (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at  TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sentiment_predictions (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transcription_id       UUID NOT NULL,
    model_id               VARCHAR(100) NOT NULL,
    predicted_sentiment_id UUID NOT NULL,
    created_at             TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    -- Ensures a specific model can only have one sentiment prediction per transcription
    UNIQUE(transcription_id, model_id),

    CONSTRAINT fk_transcription 
        FOREIGN KEY (transcription_id) REFERENCES transcriptions(id) ON DELETE CASCADE,
    CONSTRAINT fk_model 
        FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE,
    CONSTRAINT fk_predicted_label 
        FOREIGN KEY (predicted_sentiment_id) REFERENCES sentiment_labels(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS sentiment_evaluations (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prediction_id       UUID NOT NULL UNIQUE, -- One human evaluation per prediction
    evaluator_id        UUID NOT NULL,
    is_correct          BOOLEAN NOT NULL,
    actual_sentiment_id UUID NOT NULL,
    evaluated_at        TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_prediction 
        FOREIGN KEY (prediction_id) REFERENCES sentiment_predictions(id) ON DELETE CASCADE,
    CONSTRAINT fk_evaluator 
        FOREIGN KEY (evaluator_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_actual_label 
        FOREIGN KEY (actual_sentiment_id) REFERENCES sentiment_labels(id) ON DELETE RESTRICT
);

-- Indexes for grouping and performance
CREATE INDEX IF NOT EXISTS idx_sentiment_evals_date ON sentiment_evaluations(evaluated_at);
CREATE INDEX IF NOT EXISTS idx_sentiment_preds_model ON sentiment_predictions(model_id);
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP TABLE IF EXISTS sentiment_evaluations;
DROP TABLE IF EXISTS sentiment_predictions;
DROP TABLE IF EXISTS sentiment_labels;
-- +goose StatementEnd