-- +goose Up
-- +goose StatementBegin

INSERT INTO sentiment_labels (name, description) VALUES
    ('Happy', 'Feeling joy, contentment, and pleasure'),
    ('Excited', 'Feeling enthusiastic, energetic, and eager'),
    ('Proud', 'Feeling satisfied with accomplishment or achievement'),
    ('Loved', 'Feeling cherished, valued, and cared for'),
    ('Relieved', 'Feeling free from worry or stress'),
    ('Grateful', 'Feeling thankful and appreciative'),
    ('Sad', 'Feeling sorrowful, melancholy, or unhappy'),
    ('Lonely', 'Feeling isolated or disconnected from others'),
    ('Hopeless', 'Feeling without hope or prospects'),
    ('Guilty', 'Feeling responsible or ashamed of wrongdoing'),
    ('Ashamed', 'Feeling embarrassed or humiliated'),
    ('Angry', 'Feeling intense displeasure or hostility'),
    ('Frustrated', 'Feeling annoyed or thwarted in goals'),
    ('Irritated', 'Feeling annoyed or bothered'),
    ('Afraid', 'Feeling fear or dread'),
    ('Anxious', 'Feeling worried or apprehensive'),
    ('Overwhelmed', 'Feeling unable to cope with circumstances'),
    ('Confused', 'Feeling uncertain or disoriented'),
    ('Curious', 'Feeling interested or inquisitive'),
    ('Doubtful', 'Feeling uncertain or skeptical'),
    ('Embarrassed', 'Feeling self-conscious or awkward'),
    ('Insecure', 'Feeling uncertain about oneself'),
    ('Jealous', 'Feeling envious or threatened'),
    ('Rejected', 'Feeling unwanted or excluded');

-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin

DELETE FROM sentiment_labels WHERE name IN (
    'Happy', 'Excited', 'Proud', 'Loved', 'Relieved', 'Grateful',
    'Sad', 'Lonely', 'Hopeless', 'Guilty', 'Ashamed',
    'Angry', 'Frustrated', 'Irritated',
    'Afraid', 'Anxious', 'Overwhelmed',
    'Confused', 'Curious', 'Doubtful',
    'Embarrassed', 'Insecure', 'Jealous', 'Rejected'
);

-- +goose StatementEnd
