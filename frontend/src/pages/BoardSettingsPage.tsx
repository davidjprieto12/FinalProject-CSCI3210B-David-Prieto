import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { SingleFieldForm } from "../components/SingleFieldForm";
import { useAuth } from "../hooks/useAuth";
import {
  useBoard, useBoardMembers, useDeleteBoard, useLeaveBoard,
  useRegenerateCode, useRemoveMember, useUpdateBoard,
} from "../hooks/useBoards";
import { isNotFound, parseApiError } from "../utils/errors";
import { NotFoundPage } from "./NotFoundPage";
import { Spinner } from "../components/Spinner";

export function BoardSettingsPage() {
  const { boardId } = useParams<{ boardId: string }>();
  const id = Number(boardId);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: board, error, isLoading } = useBoard(id);
  const { data: members } = useBoardMembers(id);
  const updateBoard = useUpdateBoard(id);
  const regenerate = useRegenerateCode(id);
  const removeMember = useRemoveMember(id);
  const leaveBoard = useLeaveBoard();
  const deleteBoard = useDeleteBoard();
  const [renameError, setRenameError] = useState<string | null>(null);
  const [copyingCode, setCopyingCode] = useState(false);

  if (!Number.isFinite(id) || (error && isNotFound(error))) {
    return <NotFoundPage message="That board doesn't exist, or you aren't a member of it." />;
  }
  if (isLoading || !board) return <main id="main-content" tabIndex={-1}><Spinner /></main>;

  const isOwner = board.my_role === "owner";

  const handleRename = async (name: string): Promise<boolean> => {
    setRenameError(null);
    try {
      await updateBoard.mutateAsync({ name });
      return true;
    } catch (e) {
      const parsed = parseApiError(e);
      setRenameError(parsed.fields.name?.[0] ?? parsed.message);
      return false;
    }
  };

  const copyCode = async () => {
    setCopyingCode(true);
    try {
      await navigator.clipboard.writeText(board.invite_code);
      toast.success("Invite code copied");
    } catch {
      toast.error("Couldn't copy. Select the code and copy it manually.");
    } finally {
      setCopyingCode(false);
    }
  };

  return (
    <main id="main-content" tabIndex={-1}>
      <h1>{board.name} settings</h1>

      <section className="settings-section" aria-label="Invite code" aria-busy={copyingCode || regenerate.isPending}>
        <h2>Invite code</h2>
        <p className="invite-code-actions">
          <code>{board.invite_code}</code>{" "}
          <button type="button" className="secondary-button" disabled={copyingCode} onClick={copyCode}>
            {copyingCode ? "Copying…" : "Copy"}
          </button>
          {isOwner && (
            <button
              type="button"
              className="danger-button"
              disabled={regenerate.isPending}
              onClick={() => {
                if (window.confirm("Generate a new code? The current one will stop working.")) {
                  regenerate.mutate();
                }
              }}
            >
              {regenerate.isPending ? "Generating…" : "Generate new code"}
            </button>
          )}
        </p>
      </section>

      {isOwner && (
        <section className="settings-section" aria-label="Rename board" aria-busy={updateBoard.isPending}>
          <h2>Rename</h2>
          <SingleFieldForm
            id="board-rename"
            label="New name"
            buttonLabel="Rename"
            maxLength={60}
            onSubmit={handleRename}
            submitting={updateBoard.isPending}
            error={renameError}
            pendingLabel="Renaming…"
          />
        </section>
      )}

      <section className="settings-section" aria-label="Members" aria-busy={removeMember.isPending}>
        <h2>Members ({members?.length ?? board.member_count})</h2>
        <ul className="members-list">
          {members?.map((m) => (
            <li className="member-row" key={m.user.id} aria-busy={removeMember.isPending && removeMember.variables === m.user.id}>
              <span className="member-details">
                {m.user.display_name || m.user.username}
                {m.user.id === user?.id && " (you)"} · {m.role === "owner" ? "Owner" : "Member"}
              </span>
              {isOwner && m.role !== "owner" && (
                <button
                  type="button"
                  className="danger-button"
                  disabled={removeMember.isPending}
                  onClick={() => {
                    if (window.confirm(`Remove ${m.user.display_name || m.user.username}?`)) {
                      removeMember.mutate(m.user.id);
                    }
                  }}
                >
                  {removeMember.isPending && removeMember.variables === m.user.id ? "Removing…" : "Remove"}
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="settings-section settings-danger-zone" aria-label="Leave or delete" aria-busy={deleteBoard.isPending || leaveBoard.isPending}>
        {isOwner ? (
          <>
            <h2>Delete board</h2>
            <p>This permanently deletes the board and every event on it.</p>
            <button
              type="button"
              className="danger-button"
              disabled={deleteBoard.isPending}
              onClick={() => {
                if (window.confirm(`Delete "${board.name}" and all its events?`)) {
                  deleteBoard.mutate(id, { onSuccess: () => navigate("/") });
                }
              }}
            >
              {deleteBoard.isPending ? "Deleting…" : "Delete board"}
            </button>
          </>
        ) : (
          <>
            <h2>Leave board</h2>
            <button
              type="button"
              disabled={leaveBoard.isPending}
              onClick={() => {
                if (window.confirm(`Leave "${board.name}"?`)) {
                  leaveBoard.mutate(id, { onSuccess: () => navigate("/") });
                }
              }}
            >
              {leaveBoard.isPending ? "Leaving…" : "Leave board"}
            </button>
          </>
        )}
      </section>
    </main>
  );
}