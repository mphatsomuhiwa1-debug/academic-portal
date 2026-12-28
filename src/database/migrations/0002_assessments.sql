CREATE TABLE assessment_categories (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL COLLATE NOCASE UNIQUE,
    is_system INTEGER NOT NULL DEFAULT 0
        CHECK (is_system IN (0, 1)),
    created_at TEXT NOT NULL
);

CREATE TABLE assessments (
    id TEXT PRIMARY KEY NOT NULL,

    module_id TEXT NOT NULL,
    category_id TEXT NOT NULL,

    title TEXT NOT NULL,
    assessment_date TEXT NOT NULL,

    weight_percentage REAL
        CHECK (
            weight_percentage IS NULL
            OR (weight_percentage >= 0 AND weight_percentage <= 100)
        ),

    maximum_score REAL NOT NULL
        CHECK (maximum_score > 0),

    score_achieved REAL
        CHECK (
            score_achieved IS NULL
            OR (
                score_achieved >= 0
                AND score_achieved <= maximum_score
            )
        ),

    status TEXT NOT NULL DEFAULT 'upcoming'
        CHECK (status IN ('upcoming', 'submitted', 'graded')),

    feedback TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,

    FOREIGN KEY (module_id)
        REFERENCES local_modules(id)
        ON DELETE RESTRICT,

    FOREIGN KEY (category_id)
        REFERENCES assessment_categories(id)
        ON DELETE RESTRICT,

    CHECK (
        (status = 'graded' AND score_achieved IS NOT NULL)
        OR
        (status IN ('upcoming', 'submitted') AND score_achieved IS NULL)
    )
);

CREATE INDEX idx_assessments_module
ON assessments(module_id);

CREATE INDEX idx_assessments_category
ON assessments(category_id);

CREATE INDEX idx_assessments_date
ON assessments(assessment_date);

CREATE INDEX idx_assessments_status
ON assessments(status);

INSERT INTO assessment_categories (id, name, is_system, created_at)
VALUES
    ('system:test', 'Test', 1, CURRENT_TIMESTAMP),
    ('system:assignment', 'Assignment', 1, CURRENT_TIMESTAMP),
    ('system:practical', 'Practical', 1, CURRENT_TIMESTAMP),
    ('system:presentation', 'Presentation', 1, CURRENT_TIMESTAMP),
    ('system:midterm', 'Midterm', 1, CURRENT_TIMESTAMP),
    ('system:final-exam', 'Final Examination', 1, CURRENT_TIMESTAMP),
    ('system:weekly-exam', 'Weekly Examination', 1, CURRENT_TIMESTAMP);
