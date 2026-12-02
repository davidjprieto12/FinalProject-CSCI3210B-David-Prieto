import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export function WelcomePage() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <p>Loading…</p>;
  if (user) return <Navigate to="/" replace />;

  return (
    <main>
      <h1>Hangout Board</h1>
      <p>Plan hangouts with friends, from the first idea to the final headcount.</p>
      <ol aria-label="How it works">
        <li>Create a board for your friend group, or join one with an invite code.</li>
        <li>Pitch ideas and move them from Idea to Confirmed as plans come together.</li>
        <li>RSVP, comment, and see who's in.</li>
      </ol>
      <p>
        <Link to="/login?mode=register">Create an account</Link>{" "}
        <Link to="/login">Log in</Link>
      </p>
    </main>
  );
}