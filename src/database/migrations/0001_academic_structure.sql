CREATE TABLE local_modules (
    id TEXT PRIMARY KEY NOT NULL,
    cloud_module_id TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    academic_year TEXT,
    semester TEXT,
    cached_at TEXT NOT NULL,
    archived_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX idx_local_modules_active
ON local_modules(archived_at);

CREATE TABLE local_topics (
    id TEXT PRIMARY KEY NOT NULL,
    cloud_topic_id TEXT UNIQUE,
    module_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    cached_at TEXT NOT NULL,
    archived_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,

    FOREIGN KEY (module_id)
        REFERENCES local_modules(id)
        ON DELETE RESTRICT
);

CREATE INDEX idx_local_topics_module
ON local_topics(module_id);

CREATE INDEX idx_local_topics_active
ON local_topics(module_id, archived_at);


