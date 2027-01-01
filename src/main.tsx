import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Global design system + Tailwind MUST load first
import './index.css';
// Auth screen styles loaded after variables are defined
import './components/auth/auth.css';

import App from './App';
import { studyHubDatabase } from './database';
import { SplashScreen } from './components/splash/SplashScreen';

const SPLASH_DURATION = 3500;
const EXIT_DURATION = 400;

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

async function startApplication() {
  const rootElement = document.getElementById('root');

  if (!rootElement) {
    throw new Error('Root element not found.');
  }

  const root = createRoot(rootElement);

  // Display the Study Hub splash screen.
  root.render(
    <StrictMode>
      <SplashScreen />
    </StrictMode>
  );

  try {
    // Start the local database.
    const databaseReady = studyHubDatabase.initialise();

    // Keep the splash screen visible for at least 3.5 seconds.
    await Promise.all([
      databaseReady,
      delay(SPLASH_DURATION),
    ]);

    // Begin the splash screen exit animation.
    root.render(
      <StrictMode>
        <SplashScreen isExiting />
      </StrictMode>
    );

    await delay(EXIT_DURATION);

    // Load the main application.
    root.render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  } catch (error) {
    console.error('Failed to start Study Hub:', error);

    root.render(
      <main
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '24px',
          textAlign: 'center',
          fontFamily: 'sans-serif',
        }}
      >
        <div>
          <h1>Study Hub</h1>
          <p>We couldn't initialise the application.</p>
          <p>Please refresh and try again.</p>
        </div>
      </main>
    );
  }
}

void startApplication();