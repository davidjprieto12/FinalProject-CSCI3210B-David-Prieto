import { useState, type SubmitEvent } from "react";
import { useChangePassword, useUpdateAccount } from "../hooks/useAccount";
import { useAuth } from "../hooks/useAuth";
import { parseApiError, type FieldErrors } from "../utils/errors";

const showErrors = (errors: FieldErrors, name: string) =>
  (errors[name] ?? []).map((m) => <p key={m} role="alert">{m}</p>);

export function AccountPage() {
  const { user } = useAuth();
  const updateAccount = useUpdateAccount();
  const changePassword = useChangePassword();
  const [username, setUsername] = useState(user?.username ?? "");
  const [displayName, setDisplayName] = useState(user?.display_name ?? "");
  const [profileErrors, setProfileErrors] = useState<FieldErrors>({});
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<FieldErrors>({});
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);

  const saveProfile = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setProfileErrors({});
    updateAccount.mutate(
      { username, display_name: displayName },
      { onError: (error) => setProfileErrors(parseApiError(error).fields) }
    );
  };

  const savePassword = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasswordErrors({});
    setPasswordMessage(null);
    if (next !== confirm) {
      setPasswordErrors({ confirm: ["The new passwords don't match."] });
      return;
    }
    changePassword.mutate(
      { current_password: current, new_password: next },
      {
        onSuccess: () => { setCurrent(""); setNext(""); setConfirm(""); },
        onError: (error) => {
          const parsed = parseApiError(error);
          setPasswordErrors(parsed.fields);
          setPasswordMessage(parsed.message);
        },
      }
    );
  };

  return (
    <main>
      <h1>Your account</h1>

      <form className="account-form" onSubmit={saveProfile} aria-label="Profile">
        <h2>Profile</h2>
        <label htmlFor="acct-username">Username</label>
        <input id="acct-username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        {showErrors(profileErrors, "username")}
        <label htmlFor="acct-display">Display name</label>
        <input id="acct-display" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        {showErrors(profileErrors, "display_name")}
        <button type="submit" disabled={updateAccount.isPending}>Save profile</button>
      </form>

      <form className="account-form" onSubmit={savePassword} aria-label="Change password">
        <h2>Change password</h2>
        {passwordMessage && <p role="alert">{passwordMessage}</p>}
        <label htmlFor="acct-current">Current password</label>
        <input id="acct-current" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        {showErrors(passwordErrors, "current_password")}
        <label htmlFor="acct-new">New password</label>
        <input id="acct-new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
        {showErrors(passwordErrors, "new_password")}
        <label htmlFor="acct-confirm">Confirm new password</label>
        <input id="acct-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        {showErrors(passwordErrors, "confirm")}
        <button type="submit" disabled={changePassword.isPending}>Change password</button>
      </form>
    </main>
  );
}