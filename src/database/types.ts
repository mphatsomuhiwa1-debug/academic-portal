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

export type WorkerRequest = {
  id: string;
  type: 'persistence-test';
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
      type: 'error';
      error: string;
    };
