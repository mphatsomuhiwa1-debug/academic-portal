
export type DatabaseStatus = {
  ready: boolean;
  sqliteVersion: string;
  storage: 'opfs';
  filename: string;
};

export type PersistenceTestResult = {
  recordId: string;
  message: string;
  persisted: boolean;
};

export type DatabaseDiagnosticResult = {
  sqliteVersion: string;
  databaseFilename: string;
  tables: string[];
  migrations: {
    version: string;
    appliedAt: string;
  }[];
  indexes: string[];
  foreignKeyViolations: unknown[][];
  integrityCheck: string[];
};

export type WorkerRequest =
  | {
      id: string;
      type: 'persistence-test';
    }
  | {
      id: string;
      type: 'database-diagnostics';
    };

export type WorkerResponse =
  | {
      id: string;
      type: 'ready';
      payload: DatabaseStatus;
    }
  | {
      id: string;
      type: 'persistence-test-result';
      payload: PersistenceTestResult;
    }
  | {
      id: string;
      type: 'database-diagnostics-result';
      payload: DatabaseDiagnosticResult;
    }
  | {
      id: string;
      type: 'error';
      error: string;
    };
