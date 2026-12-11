import { Link } from "react-router-dom";

interface NotFoundPageProps {
  message?: string;
}

export function NotFoundPage({
  message = "That page doesn't exist.",
}: NotFoundPageProps) {
  return (
    <main id="main-content" tabIndex={-1}>
      <h1>Not found</h1>
      <p id="not-found-message" role="alert">{message}</p>
      <Link to="/">Back to the board</Link>
    </main>
  );
}