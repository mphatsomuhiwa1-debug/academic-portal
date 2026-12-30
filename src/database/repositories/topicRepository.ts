
import { SQLiteConnection } from '../connection';

export type LocalTopic = {
  id: string;
  cloudTopicId: string | null;
  moduleId: string;
  title: string;
  description: string | null;
  sortOrder: number;
  cachedAt: string;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateTopicInput = {
  cloudTopicId?: string | null;
  moduleId: string;
  title: string;
  description?: string | null;
  sortOrder?: number;
};

export type UpdateTopicInput = {
  title: string;
  description?: string | null;
  sortOrder: number;
};

const TOPIC_COLUMNS = `
  id,
  cloud_topic_id,
  module_id,
  title,
  description,
  sort_order,
  cached_at,
  archived_at,
  created_at,
  updated_at
`;

function mapTopic(row: unknown[]): LocalTopic {
  return {
    id: String(row[0]),
    cloudTopicId: row[1] === null ? null : String(row[1]),
    moduleId: String(row[2]),
    title: String(row[3]),
    description: row[4] === null ? null : String(row[4]),
    sortOrder: Number(row[5]),
    cachedAt: String(row[6]),
    archivedAt: row[7] === null ? null : String(row[7]),
    createdAt: String(row[8]),
    updatedAt: String(row[9]),
  };
}

export class TopicRepository {
  private readonly database: SQLiteConnection;

  constructor(database: SQLiteConnection) {
    this.database = database;
  }

  async create(input: CreateTopicInput): Promise<LocalTopic> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const rows = await this.database.query(
      `INSERT INTO local_topics (
        id, cloud_topic_id, module_id, title, description,
        sort_order, cached_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      RETURNING ${TOPIC_COLUMNS}`,
      [
        id,
        input.cloudTopicId ?? null,
        input.moduleId,
        input.title,
        input.description ?? null,
        input.sortOrder ?? 0,
        now,
        now,
        now,
      ]
    );

    if (!rows[0]) {
      throw new Error('Failed to create topic.');
    }

    return mapTopic(rows[0]);
  }

  async findById(id: string): Promise<LocalTopic | null> {
    const rows = await this.database.query(
      `SELECT ${TOPIC_COLUMNS}
       FROM local_topics
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    return rows[0] ? mapTopic(rows[0]) : null;
  }

  async findByCloudId(
    cloudTopicId: string
  ): Promise<LocalTopic | null> {
    const rows = await this.database.query(
      `SELECT ${TOPIC_COLUMNS}
       FROM local_topics
       WHERE cloud_topic_id = ?
       LIMIT 1`,
      [cloudTopicId]
    );

    return rows[0] ? mapTopic(rows[0]) : null;
  }

  async listByModule(moduleId: string): Promise<LocalTopic[]> {
    const rows = await this.database.query(
      `SELECT ${TOPIC_COLUMNS}
       FROM local_topics
       WHERE module_id = ?
       AND archived_at IS NULL
       ORDER BY sort_order ASC, title COLLATE NOCASE ASC`,
      [moduleId]
    );

    return rows.map(mapTopic);
  }

  async update(
    id: string,
    input: UpdateTopicInput
  ): Promise<LocalTopic> {
    const now = new Date().toISOString();

    const rows = await this.database.query(
      `UPDATE local_topics
       SET title = ?,
           description = ?,
           sort_order = ?,
           cached_at = ?,
           updated_at = ?
       WHERE id = ?
       AND archived_at IS NULL
       RETURNING ${TOPIC_COLUMNS}`,
      [
        input.title,
        input.description ?? null,
        input.sortOrder,
        now,
        now,
        id,
      ]
    );

    if (!rows[0]) {
      throw new Error('Active topic not found.');
    }

    return mapTopic(rows[0]);
  }

  async archive(id: string): Promise<LocalTopic> {
    const now = new Date().toISOString();

    const rows = await this.database.query(
      `UPDATE local_topics
       SET archived_at = ?,
           updated_at = ?
       WHERE id = ?
       AND archived_at IS NULL
       RETURNING ${TOPIC_COLUMNS}`,
      [now, now, id]
    );

    if (!rows[0]) {
      throw new Error('Active topic not found.');
    }

    return mapTopic(rows[0]);
  }

  async restore(id: string): Promise<LocalTopic> {
    const now = new Date().toISOString();

    const rows = await this.database.query(
      `UPDATE local_topics
       SET archived_at = NULL,
           updated_at = ?
       WHERE id = ?
       AND archived_at IS NOT NULL
       RETURNING ${TOPIC_COLUMNS}`,
      [now, id]
    );

    if (!rows[0]) {
      throw new Error('Archived topic not found.');
    }

    return mapTopic(rows[0]);
  }
}
