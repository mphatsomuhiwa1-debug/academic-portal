type MigrationDatabase = {
  exec: (...args: any[]) => any;
};

const migrationFiles = import.meta.glob<string>(
  '../migrations/*.sql',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);

export function runMigrations(database: MigrationDatabase): number {
  database.exec({
    sql: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY NOT NULL,
        applied_at TEXT NOT NULL
      )
    `,
  });

  const migrations = Object.entries(migrationFiles)
    .sort(([a], [b]) => a.localeCompare(b));

  let appliedCount = 0;

  for (const [filename, sql] of migrations) {
    const version = filename.split('/').pop()?.replace('.sql', '');

    if (!version) {
      throw new Error(`Invalid migration filename: ${filename}`);
    }

    const existing = database.exec({
      sql: `
        SELECT version
        FROM schema_migrations
        WHERE version = ?
      `,
      bind: [version],
      returnValue: 'resultRows',
    });

    if (existing.length > 0) {
      continue;
    }

    try {
      database.exec({ sql: 'BEGIN IMMEDIATE' });

      database.exec({ sql });

      database.exec({
        sql: `
          INSERT INTO schema_migrations (version, applied_at)
          VALUES (?, ?)
        `,
        bind: [version, new Date().toISOString()],
      });

      database.exec({ sql: 'COMMIT' });

      appliedCount++;
    } catch (error) {
      database.exec({ sql: 'ROLLBACK' });

      throw new Error(
        `Migration ${version} failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  return appliedCount;
}

