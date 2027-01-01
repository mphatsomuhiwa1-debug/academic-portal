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
      `Study Hub. database ready. Applied ${appliedMigrations} migration(s).`,
    );

    database = opfsDatabase as typeof database;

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
    sendMessage({
      id: 'initialisation',
      type: 'error',
      error:
        error instanceof Error
          ? error.message
          : 'Unknown database initialisation error',
    });
  }
}

function executeQuery(request: WorkerRequest): void {
  if (!database) {
    throw new Error('Database has not been initialised.');
  }

  const rows = database.exec({
    sql: request.sql,
    bind: request.bind ?? [],
    returnValue: 'resultRows',
  });

  sendMessage({
    id: request.id,
    type: 'query-result',
    payload: { rows },
  });
}

workerScope.onmessage = (
  event: MessageEvent<WorkerRequest>,
): void => {
  try {
    executeQuery(event.data);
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