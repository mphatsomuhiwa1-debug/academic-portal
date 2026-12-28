import { SQLiteConnection } from './connection';

function requireElement<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) {
    throw new Error(`Element not found: ${selector}`);
  }
  return el;
}

const statusElement = requireElement<HTMLParagraphElement>('#status');
const resultsElement = requireElement<HTMLPreElement>('#results');
const testButton = requireElement<HTMLButtonElement>('#test-button');
const reloadButton = requireElement<HTMLButtonElement>('#reload-button');

const connection = new SQLiteConnection();

reloadButton.addEventListener('click', () => {
  window.location.reload();
});

async function initialise(): Promise<void> {
  try {
    const status = await connection.ready();

    statusElement.textContent = 'SQLite is ready!';
    resultsElement.textContent = [
      `SQLite version: ${status.sqliteVersion}`,
      `Storage: ${status.storage}`,
      `Database filename: ${status.filename}`,
    ].join('\n');

    testButton.disabled = false;
  } catch (error) {
    statusElement.textContent = 'Database initialisation failed.';

    resultsElement.textContent =
      error instanceof Error ? error.message : String(error);
  }
}

testButton.addEventListener('click', async () => {
  testButton.disabled = true;
  statusElement.textContent = 'Running persistence test...';

  try {
    const result = await connection.runPersistenceTest();

    statusElement.textContent = 'Database operation successful!';

    resultsElement.textContent +=
      `\n\nRecord ID: ${result.recordId}` +
      `\nMessage: ${result.message}` +
      `\nRetrieved successfully: ${result.persisted}`;
  } catch (error) {
    statusElement.textContent = 'Database test failed.';

    resultsElement.textContent +=
      `\n\nError: ${error instanceof Error ? error.message : String(error)}`;
  } finally {
    testButton.disabled = false;
  }
});

void initialise();