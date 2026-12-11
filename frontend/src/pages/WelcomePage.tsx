import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Spinner } from "../components/Spinner";

export function WelcomePage() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <main id="main-content" tabIndex={-1}><Spinner /></main>;
  if (user) return <Navigate to="/" replace />;

  return (
    <main className="welcome-page" id="main-content" tabIndex={-1}>
      <h1>Hangout Board</h1>
      <p className="welcome-intro">Plan hangouts with friends, from the first idea to the final headcount.</p>
      <ol className="welcome-steps" aria-label="How it works">
        <li>Create a board for your friend group, or join one with an invite code.</li>
        <li>Pitch ideas and move them from Idea to Confirmed as plans come together.</li>
        <li>RSVP, comment, and see who's in.</li>
      </ol>
      <div className="welcome-actions">
        <Link className="primary-link" to="/login?mode=register">Create an account</Link>
        <Link className="secondary-link" to="/login">Log in</Link>
      </div>
    </main>
  );
}