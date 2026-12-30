import { runMigrations } from './migrations';
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import type {
  WorkerRequest,
  WorkerResponse,
} from '../types';

const workerScope = self as unknown as DedicatedWorkerGlobalScope;

let database: {
  exec: (options: {
    sql: string;
    bind?: (string | number | null)[];
    returnValue?: 'resultRows';
  }) => unknown[][];
  close: () => void;
  filename: string;
} | null = null;

let sqliteVersion = '';

function sendMessage(response: WorkerResponse): void {
  workerScope.postMessage(response);
}

async function initialiseDatabase(): Promise<void> {
  try {
    const sqlite3 = await sqlite3InitModule();

    sqliteVersion = sqlite3.version.libVersion;

    // OPFS must be available. We deliberately do not fall back
    // to a temporary in-memory database.
    if (typeof sqlite3.oo1.OpfsDb !== 'function') {
      throw new Error(
        'Persistent browser storage (OPFS) is unavailable.',
      );
    }

    const opfsDatabase = new sqlite3.oo1.OpfsDb(
      '/studyhub-local.sqlite3',
    );
      opfsDatabase.exec({
  sql: 'PRAGMA foreign_keys = ON',
    });

const appliedMigrations = await runMigrations(opfsDatabase);

console.info(
  `Study Hub database ready. Applied ${appliedMigrations} migration(s).`,
);
    database = opfsDatabase as typeof database;

    opfsDatabase.exec({
      sql: `
        CREATE TABLE IF NOT EXISTS database_test (
          id TEXT PRIMARY KEY,
          message TEXT NOT NULL,
          created_at TEXT NOT NULL
        )
      `,
    });

    sendMessage({
      id: 'initialisation',
      type: 'ready',
      payload: {
        ready: true,
        sqliteVersion,
        storage: 'opfs',
        filename: opfsDatabase.filename,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Unknown database initialisation error';

    sendMessage({
      id: 'initialisation',
      type: 'error',
      error: message,
    });
  }
}

function runPersistenceTest(id: string): void {
  if (!database) {
    throw new Error('Database has not been initialised.');
  }

  const recordId = 'studyhub-persistence-test';

  database.exec({
    sql: `
      INSERT OR IGNORE INTO database_test (id, message, created_at)
      VALUES (?, ?, ?)
    `,
    bind: [
      recordId,
      'Study Hub SQLite is working.',
      new Date().toISOString(),
    ],
  });

  const rows = database.exec({
    sql: `
      SELECT id, message, created_at
      FROM database_test
      WHERE id = ?
    `,
    bind: [recordId],
    returnValue: 'resultRows',
  });

  const record = rows[0];

  if (!record || record[0] !== recordId) {
    throw new Error('Could not retrieve the test record.');
  }

  sendMessage({
    id,
    type: 'persistence-test-result',
    payload: {
      recordId: String(record[0]),
      message: String(record[1]),
      persisted: true,
    },
  });
}

workerScope.onmessage = (
  event: MessageEvent<WorkerRequest>,
): void => {
  try {
    const request = event.data;

    if (request.type === 'persistence-test') {
      runPersistenceTest(request.id);
    }
  } catch (error) {
    sendMessage({
      id: event.data.id,
      type: 'error',
      error:
        error instanceof Error
          ? error.message
          : 'Unknown database operation error',
    });
  }
};

void initialiseDatabase();