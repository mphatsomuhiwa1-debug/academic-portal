-- =====================================================
-- STUDY SESSIONS
-- =====================================================

CREATE TABLE study_sessions (
    id TEXT PRIMARY KEY NOT NULL,

    module_id TEXT,

    -- Reference to a cloud study task.
    -- This is an identifier only, not a cloud sync record.
    cloud_task_id TEXT,

    activity_type TEXT NOT NULL DEFAULT 'general'
        CHECK (
            activity_type IN (
                'general',
                'revision',
                'assignment',
                'reading',
                'practice',
                'exam_preparation',
                'other'
            )
        ),

    status TEXT NOT NULL DEFAULT 'active'
        CHECK (
            status IN ('active', 'paused', 'completed')
        ),

    started_at TEXT NOT NULL,
    completed_at TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,

    FOREIGN KEY (module_id)
        REFERENCES local_modules(id)
        ON DELETE RESTRICT,

    CHECK (
        completed_at IS NULL OR completed_at >= started_at
    ),

    CHECK (
        (status = 'completed' AND completed_at IS NOT NULL)
        OR
        (status IN ('active', 'paused') AND completed_at IS NULL)
    )
);

-- Only one unfinished session at a time.
CREATE UNIQUE INDEX idx_one_unfinished_session
ON study_sessions(status)
WHERE status IN ('active', 'paused');

CREATE INDEX idx_study_sessions_module
ON study_sessions(module_id);

CREATE INDEX idx_study_sessions_status
ON study_sessions(status);

CREATE INDEX idx_study_sessions_started
ON study_sessions(started_at);


-- =====================================================
-- STUDY SESSION TIMING SEGMENTS
-- =====================================================

CREATE TABLE study_session_segments (
    id TEXT PRIMARY KEY NOT NULL,

    session_id TEXT NOT NULL,

    started_at TEXT NOT NULL,
    ended_at TEXT,

    FOREIGN KEY (session_id)
        REFERENCES study_sessions(id)
        ON DELETE CASCADE,

    CHECK (
        ended_at IS NULL OR ended_at >= started_at
    )
);

-- Only one running timing segment per session.
CREATE UNIQUE INDEX idx_one_open_segment_per_session
ON study_session_segments(session_id)
WHERE ended_at IS NULL;

CREATE INDEX idx_session_segments_session
ON study_session_segments(session_id);


-- =====================================================
-- TOPICS COVERED IN A SESSION
-- =====================================================

CREATE TABLE study_session_topics (
    id TEXT PRIMARY KEY NOT NULL,

    session_id TEXT NOT NULL,
    topic_id TEXT NOT NULL,

    added_at TEXT NOT NULL,

    FOREIGN KEY (session_id)
        REFERENCES study_sessions(id)
        ON DELETE CASCADE,

    FOREIGN KEY (topic_id)
        REFERENCES local_topics(id)
        ON DELETE RESTRICT,

    UNIQUE(session_id, topic_id)
);

CREATE INDEX idx_session_topics_session
ON study_session_topics(session_id);

CREATE INDEX idx_session_topics_topic
ON study_session_topics(topic_id);


-- =====================================================
-- SESSION REFLECTIONS
-- =====================================================

CREATE TABLE session_reflections (
    id TEXT PRIMARY KEY NOT NULL,

    session_id TEXT NOT NULL UNIQUE,

    what_studied TEXT,
    understood TEXT,
    struggled_with TEXT,
    revisit_notes TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,

    FOREIGN KEY (session_id)
        REFERENCES study_sessions(id)
        ON DELETE CASCADE
);
