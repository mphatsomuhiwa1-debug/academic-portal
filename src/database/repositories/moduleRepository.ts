import { SQLiteConnection } from '../connection';

export type LocalModule = {
  id: string;
  cloudModuleId: string;
  name: string;
  code: string;
  academicYear: string | null;
  semester: string | null;
  cachedAt: string;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateModuleInput = {
  cloudModuleId: string;
  name: string;
  code: string;
  academicYear?: string | null;
  semester?: string | null;
};

export type UpdateModuleInput = {
  name: string;
  code: string;
  academicYear?: string | null;
  semester?: string | null;
};

const MODULE_COLUMNS = `
  id,
  cloud_module_id,
  name,
  code,
  academic_year,
  semester,
  cached_at,
  archived_at,
  created_at,
  updated_at
`;

function mapModule(row: unknown[]): LocalModule {
  return {
    id: String(row[0]),
    cloudModuleId: String(row[1]),
    name: String(row[2]),
    code: String(row[3]),
    academicYear: row[4] === null ? null : String(row[4]),
    semester: row[5] === null ? null : String(row[5]),
    cachedAt: String(row[6]),
    archivedAt: row[7] === null ? null : String(row[7]),
    createdAt: String(row[8]),
    updatedAt: String(row[9]),
  };
}

export class ModuleRepository {
    async syncFromCloud(
  modules: {
    id: string;
    name: string;
    code: string | null;
    yearOfStudy: number;
    periodSequence: number;
  }[],
): Promise<LocalModule[]> {
  const now = new Date().toISOString();
  const syncedModules: LocalModule[] = [];

  for (const module of modules) {
    const rows = await this.database.query(
      `
        INSERT INTO local_modules (
          id,
          cloud_module_id,
          name,
          code,
          academic_year,
          semester,
          cached_at,
          archived_at,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)

        ON CONFLICT(cloud_module_id)
        DO UPDATE SET
          name = excluded.name,
          code = excluded.code,
          academic_year = excluded.academic_year,
          semester = excluded.semester,
          cached_at = excluded.cached_at,
          archived_at = NULL,
          updated_at = excluded.updated_at

        RETURNING ${MODULE_COLUMNS}
      `,
      [
        crypto.randomUUID(),
        module.id,
        module.name,
        module.code ?? '',
        `Year ${module.yearOfStudy}`,
        `Period ${module.periodSequence}`,
        now,
        now,
        now,
      ],
    );

    if (!rows.length) {
      throw new Error(`Failed to sync module: ${module.name}`);
    }

    syncedModules.push(mapModule(rows[0]));
  }

  return syncedModules;
}
  private readonly database: SQLiteConnection;

  constructor(database: SQLiteConnection) {
    this.database = database;
  }
  async create(input: CreateModuleInput): Promise<LocalModule> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const rows = await this.database.query(
      `
        INSERT INTO local_modules (
          id,
          cloud_module_id,
          name,
          code,
          academic_year,
          semester,
          cached_at,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING ${MODULE_COLUMNS}
      `,
      [
        id,
        input.cloudModuleId,
        input.name,
        input.code,
        input.academicYear ?? null,
        input.semester ?? null,
        now,
        now,
        now,
      ],
    );

    return mapModule(rows[0]);
  }

  async findById(id: string): Promise<LocalModule | null> {
    const rows = await this.database.query(
      `
        SELECT ${MODULE_COLUMNS}
        FROM local_modules
        WHERE id = ?
        LIMIT 1
      `,
      [id],
    );

    return rows.length ? mapModule(rows[0]) : null;
  }

  async findByCloudId(
    cloudModuleId: string,
  ): Promise<LocalModule | null> {
    const rows = await this.database.query(
      `
        SELECT ${MODULE_COLUMNS}
        FROM local_modules
        WHERE cloud_module_id = ?
        LIMIT 1
      `,
      [cloudModuleId],
    );

    return rows.length ? mapModule(rows[0]) : null;
  }

  async listActive(): Promise<LocalModule[]> {
    const rows = await this.database.query(
      `
        SELECT ${MODULE_COLUMNS}
        FROM local_modules
        WHERE archived_at IS NULL
        ORDER BY name COLLATE NOCASE ASC
      `,
    );

    return rows.map(mapModule);
  }

  async update(
    id: string,
    input: UpdateModuleInput,
  ): Promise<LocalModule> {
    const now = new Date().toISOString();

    const rows = await this.database.query(
      `
        UPDATE local_modules
        SET
          name = ?,
          code = ?,
          academic_year = ?,
          semester = ?,
          cached_at = ?,
          updated_at = ?
        WHERE id = ?
          AND archived_at IS NULL
        RETURNING ${MODULE_COLUMNS}
      `,
      [
        input.name,
        input.code,
        input.academicYear ?? null,
        input.semester ?? null,
        now,
        now,
        id,
      ],
    );

    if (!rows.length) {
      throw new Error('Active module not found.');
    }

    return mapModule(rows[0]);
  }

  async archive(id: string): Promise<LocalModule> {
    const now = new Date().toISOString();

    const rows = await this.database.query(
      `
        UPDATE local_modules
        SET archived_at = ?, updated_at = ?
        WHERE id = ?
          AND archived_at IS NULL
        RETURNING ${MODULE_COLUMNS}
      `,
      [now, now, id],
    );

    if (!rows.length) {
      throw new Error('Active module not found.');
    }

    return mapModule(rows[0]);
  }

  async restore(id: string): Promise<LocalModule> {
    const now = new Date().toISOString();

    const rows = await this.database.query(
      `
        UPDATE local_modules
        SET archived_at = NULL, updated_at = ?
        WHERE id = ?
          AND archived_at IS NOT NULL
        RETURNING ${MODULE_COLUMNS}
      `,
      [now, id],
    );

    if (!rows.length) {
      throw new Error('Archived module not found.');
    }

    return mapModule(rows[0]);
  }
}
