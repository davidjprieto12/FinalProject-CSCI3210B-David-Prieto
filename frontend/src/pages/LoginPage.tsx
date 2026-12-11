import { useState, type SubmitEvent } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { authApi } from "../api/auth";
import { useAuth } from "../hooks/useAuth";
import { fieldErrorAttributes, parseApiError, type FieldErrors } from "../utils/errors";
import { FieldError } from "../components/FieldError";

export type Mode = "login" | "register";

export function LoginPage() {
  const { user, login } = useAuth();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "register" ? "register" : "login");

  if (user) return <Navigate to="/" replace />;

  const showErrors = (name: string, fieldId: string) => (
    <FieldError fieldId={fieldId} message={fields[name]} />
  );

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage(null);
    setFields({});
    setSubmitting(true);
    try {
      if (mode === "register") {
        await authApi.register({
          username,
          display_name: displayName,
          password,
        });
        toast.success("Account created!");
      }
      await login({ username, password });
    } catch (error) {
      const parsed = parseApiError(error);
      setMessage(parsed.message);
      setFields(parsed.fields);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page" id="main-content" tabIndex={-1}>
      <h1>Hangout Board</h1>
      <form className="login-form" onSubmit={handleSubmit} aria-busy={submitting}>
        <h2>{mode === "login" ? "Log in" : "Create account"}</h2>
        <FieldError fieldId="login-message" message={message} />

        <label htmlFor="username">Username</label>
        <input id="username" {...fieldErrorAttributes("username", fields.username)} value={username} onChange={(e) => setUsername(e.target.value)} required />
        {showErrors("username", "username")}

        {mode === "register" && (
          <>
            <label htmlFor="displayName">Display name</label>
            <input id="displayName" {...fieldErrorAttributes("displayName", fields.display_name)} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            {showErrors("display_name", "displayName")}
          </>
        )}

        <label htmlFor="password">Password</label>
        <input id="password" {...fieldErrorAttributes("password", fields.password)} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {showErrors("password", "password")}

        <button type="submit" disabled={submitting}>
          {submitting ? (mode === "login" ? "Signing in…" : "Creating account…") : mode === "login" ? "Log in" : "Register"}
        </button>
      </form>
      <button className="secondary-button login-mode-toggle" type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "Need an account? Register" : "Have an account? Log in"}
      </button>
    </main>
  );
}