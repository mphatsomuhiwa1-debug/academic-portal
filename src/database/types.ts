export type DatabaseStatus = {
  ready: boolean;
  sqliteVersion: string;
  storage: 'opfs';
  filename: string;
};

export type DatabaseValue = string | number | null;

export type DatabaseQueryRequest = {
  id: string;
  type: 'query';
  sql: string;
  bind?: DatabaseValue[];
};

export type WorkerRequest = DatabaseQueryRequest;

export type WorkerResponse =
  | {
      id: string;
      type: 'ready';
      payload: DatabaseStatus;
    }
  | {
      id: string;
      type: 'query-result';
      payload: {
        rows: unknown[][];
      };
    }
  | {
      id: string;
      type: 'error';
      error: string;
    };