
import { SQLiteConnection } from './connection';

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);

  if (!element) {
    throw new Error(`Element not found: ${selector}`);
  }

  return element;
}

const statusElement =
  requireElement<HTMLParagraphElement>('#status');

const resultsElement =
  requireElement<HTMLPreElement>('#results');

const testButton =
  requireElement<HTMLButtonElement>('#test-button');

const reloadButton =
  requireElement<HTMLButtonElement>('#reload-button');

const diagnosticsButton =
  requireElement<HTMLButtonElement>('#diagnostics-button');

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
    diagnosticsButton.disabled = false;
  } catch (error) {
    statusElement.textContent = 'Database initialisation failed.';

    resultsElement.textContent =
      error instanceof Error ? error.message : String(error);
  }
}

testButton.addEventListener('click', async () => {
  testButton.disabled = true;

  try {
    const result = await connection.runPersistenceTest();

    statusElement.textContent = 'Persistence test successful!';

    resultsElement.textContent += [
      '',
      `Record ID: ${result.recordId}`,
      `Message: ${result.message}`,
      `Retrieved successfully: ${result.persisted}`,
    ].join('\n');
  } catch (error) {
    statusElement.textContent = 'Persistence test failed.';

    resultsElement.textContent +=
      `\n${error instanceof Error ? error.message : String(error)}`;
  } finally {
    testButton.disabled = false;
  }
});

diagnosticsButton.addEventListener('click', async () => {
  diagnosticsButton.disabled = true;
  statusElement.textContent = 'Inspecting database...';

  try {
    const result = await connection.runDiagnostics();

    statusElement.textContent = 'Database diagnostics completed!';

    resultsElement.textContent = JSON.stringify(result, null, 2);
  } catch (error) {
    statusElement.textContent = 'Diagnostics failed.';

    resultsElement.textContent =
      error instanceof Error ? error.message : String(error);
  } finally {
    diagnosticsButton.disabled = false;
  }
});

void initialise();
