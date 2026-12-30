import type {
  DatabaseStatus,
  DatabaseValue,
  WorkerRequest,
  WorkerResponse,
} from './types';

type PendingRequest = {
  resolve: (response: WorkerResponse) => void;
  reject: (error: Error) => void;
};

export class SQLiteConnection {
  private worker: Worker;

  private pendingRequests = new Map<string, PendingRequest>();

  private requestCounter = 0;

  private readyPromise: Promise<DatabaseStatus>;

  constructor() {
    this.worker = new Worker(
      new URL('./worker/sqlite.worker.ts', import.meta.url),
      { type: 'module' },
    );

    this.worker.onmessage = (
      event: MessageEvent<WorkerResponse>,
    ) => {
      const response = event.data;
      const pending = this.pendingRequests.get(response.id);

      if (!pending) return;

      this.pendingRequests.delete(response.id);

      if (response.type === 'error') {
        pending.reject(new Error(response.error));
      } else {
        pending.resolve(response);
      }
    };

    this.worker.onerror = (event: ErrorEvent) => {
      const error = new Error(
        event.message || 'SQLite worker encountered an error.',
      );

      this.pendingRequests.forEach(({ reject }) => reject(error));
      this.pendingRequests.clear();
    };

    this.readyPromise = new Promise((resolve, reject) => {
      this.pendingRequests.set('initialisation', {
        resolve: (response) => {
          if (response.type !== 'ready') {
            reject(new Error('Unexpected initialisation response.'));
            return;
          }

          resolve(response.payload);
        },
        reject,
      });
    });
  }

  async ready(): Promise<DatabaseStatus> {
    return this.readyPromise;
  }

  async query(
    sql: string,
    bind: DatabaseValue[] = [],
  ): Promise<unknown[][]> {
    await this.ready();

    const id = `request-${++this.requestCounter}`;

    const response = await new Promise<WorkerResponse>(
      (resolve, reject) => {
        const request: WorkerRequest = {
          id,
          type: 'query',
          sql,
          bind,
        };

        this.pendingRequests.set(id, { resolve, reject });

        this.worker.postMessage(request);
      },
    );

    if (response.type !== 'query-result') {
      throw new Error('Unexpected database query response.');
    }

    return response.payload.rows;
  }

  terminate(): void {
    this.worker.terminate();
    this.pendingRequests.clear();
  }
}