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

async function calculateChecksum(sql: string): Promise<string> {
  const encoded = new TextEncoder().encode(sql);
  const hash = await crypto.subtle.digest('SHA-256', encoded);

  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export async function runMigrations(
  database: MigrationDatabase,
): Promise<number> {
  database.exec({
    sql: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY NOT NULL,
        applied_at TEXT NOT NULL,
        checksum TEXT
      )
    `,
  });

  // Upgrade databases created before checksum support.
  const columns = database.exec({
    sql: 'PRAGMA table_info(schema_migrations)',
    returnValue: 'resultRows',
  });

  const hasChecksumColumn = columns.some(
    (column: unknown[]) => column[1] === 'checksum',
  );

  if (!hasChecksumColumn) {
    database.exec({
      sql: 'ALTER TABLE schema_migrations ADD COLUMN checksum TEXT',
    });
  }

  const migrations = Object.entries(migrationFiles)
    .sort(([a], [b]) => a.localeCompare(b));

  const availableVersions = new Set<string>();
  const preparedMigrations = [];

  for (const [filename, sql] of migrations) {
    const version = filename.split('/').pop()?.replace('.sql', '');

    if (!version) {
      throw new Error(`Invalid migration filename: ${filename}`);
    }

    if (availableVersions.has(version)) {
      throw new Error(`Duplicate migration version: ${version}`);
    }

    availableVersions.add(version);

    preparedMigrations.push({
      version,
      sql,
      checksum: await calculateChecksum(sql),
    });
  }

  // An applied migration must still exist in the source files.
  const appliedRows = database.exec({
    sql: 'SELECT version FROM schema_migrations',
    returnValue: 'resultRows',
  });

  for (const row of appliedRows) {
    const version = String(row[0]);

    if (!availableVersions.has(version)) {
      throw new Error(
        `Applied migration ${version} is missing from the source files.`,
      );
    }
  }

  let appliedCount = 0;

  for (const migration of preparedMigrations) {
    const existing = database.exec({
      sql: `
        SELECT checksum
        FROM schema_migrations
        WHERE version = ?
      `,
      bind: [migration.version],
      returnValue: 'resultRows',
    });

    if (existing.length > 0) {
      const storedChecksum = existing[0][0];

      // Existing records predate checksum support.
      // Establish their initial checksum baseline.
      if (storedChecksum === null) {
        database.exec({
          sql: `
            UPDATE schema_migrations
            SET checksum = ?
            WHERE version = ?
              AND checksum IS NULL
          `,
          bind: [migration.checksum, migration.version],
        });

        continue;
      }

      if (storedChecksum !== migration.checksum) {
        throw new Error(
          `Migration ${migration.version} has changed after being applied.`,
        );
      }

      continue;
    }

    let transactionStarted = false;

    try {
      database.exec({ sql: 'BEGIN IMMEDIATE' });
      transactionStarted = true;

      database.exec({ sql: migration.sql });

      database.exec({
        sql: `
          INSERT INTO schema_migrations
            (version, applied_at, checksum)
          VALUES (?, ?, ?)
        `,
        bind: [
          migration.version,
          new Date().toISOString(),
          migration.checksum,
        ],
      });

      database.exec({ sql: 'COMMIT' });
      transactionStarted = false;

      appliedCount++;
    } catch (error) {
      if (transactionStarted) {
        try {
          database.exec({ sql: 'ROLLBACK' });
        } catch {
          // Preserve the original migration error.
        }
      }

      throw new Error(
        `Migration ${migration.version} failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  return appliedCount;
}
