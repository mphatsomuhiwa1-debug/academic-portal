
import type {
  DatabaseStatus,
  DatabaseDiagnosticResult,
  PersistenceTestResult,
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

  private sendRequest(
    request: WorkerRequest,
  ): Promise<WorkerResponse> {
    return new Promise((resolve, reject) => {
      this.pendingRequests.set(request.id, {
        resolve,
        reject,
      });

      this.worker.postMessage(request);
    });
  }

  async runPersistenceTest(): Promise<PersistenceTestResult> {
    await this.ready();

    const id = `request-${++this.requestCounter}`;

    const response = await this.sendRequest({
      id,
      type: 'persistence-test',
    });

    if (response.type !== 'persistence-test-result') {
      throw new Error('Unexpected persistence test response.');
    }

    return response.payload;
  }

  async runDiagnostics(): Promise<DatabaseDiagnosticResult> {
    await this.ready();

    const id = `request-${++this.requestCounter}`;

    const response = await this.sendRequest({
      id,
      type: 'database-diagnostics',
    });

    if (response.type !== 'database-diagnostics-result') {
      throw new Error('Unexpected diagnostic response.');
    }

    return response.payload;
  }

  terminate(): void {
    this.worker.terminate();
    this.pendingRequests.clear();
  }
}
