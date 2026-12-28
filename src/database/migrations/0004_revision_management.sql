-- =====================================================
-- TOPIC MASTERY
-- =====================================================

CREATE TABLE topic_mastery (
    id TEXT PRIMARY KEY NOT NULL,

    topic_id TEXT NOT NULL UNIQUE,

    mastery_level INTEGER NOT NULL DEFAULT 1
        CHECK (mastery_level BETWEEN 1 AND 5),

    notes TEXT,

    updated_at TEXT NOT NULL,

    FOREIGN KEY (topic_id)
        REFERENCES local_topics(id)
        ON DELETE RESTRICT
);

CREATE INDEX idx_topic_mastery_level
ON topic_mastery(mastery_level);


-- =====================================================
-- REVISION ITEMS
-- =====================================================

CREATE TABLE revision_items (
    id TEXT PRIMARY KEY NOT NULL,

    topic_id TEXT NOT NULL UNIQUE,

    next_review_at TEXT NOT NULL,

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'completed',
                'archived'
            )
        ),

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,

    FOREIGN KEY (topic_id)
        REFERENCES local_topics(id)
        ON DELETE RESTRICT
);

CREATE INDEX idx_revision_items_schedule
ON revision_items(status, next_review_at);


-- =====================================================
-- REVISION HISTORY
-- =====================================================

CREATE TABLE revision_history (
    id TEXT PRIMARY KEY NOT NULL,

    revision_item_id TEXT NOT NULL,

    reviewed_at TEXT NOT NULL,

    understanding_level INTEGER NOT NULL
        CHECK (understanding_level BETWEEN 1 AND 5),

    notes TEXT,

    FOREIGN KEY (revision_item_id)
        REFERENCES revision_items(id)
        ON DELETE RESTRICT
);

CREATE INDEX idx_revision_history_item
ON revision_history(revision_item_id);

CREATE INDEX idx_revision_history_date
ON revision_history(reviewed_at);
