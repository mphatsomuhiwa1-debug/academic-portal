
import './splash.css';

interface SplashScreenProps {
  isExiting?: boolean;
}

export function SplashScreen({
  isExiting = false,
}: SplashScreenProps) {
  return (
    <main className={`splash-screen ${isExiting ? 'splash-exit' : ''}`}>
      <div className="splash-content">

        <div className="splash-title">
          <h1>Study Hub.</h1>
        </div>

        <div className="splash-brand">
          <span>POWERED BY</span>
          <strong>METRICSLABS AFRICA</strong>
        </div>

      </div>
    </main>
  );
}
