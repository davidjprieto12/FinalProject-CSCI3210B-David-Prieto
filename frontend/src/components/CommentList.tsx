import { useState, type SubmitEvent } from "react";
import type { EventComment } from "../types/comment";
import { displayName } from "../utils/users";

interface CommentItemProps {
  comment: EventComment;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (id: number, body: string) => Promise<boolean>;
  onDelete: (id: number) => void;
  editPending: boolean;
  editPendingId?: number;
  deletePending: boolean;
  deletePendingId?: number;
}

function CommentItem({
  comment, canEdit, canDelete, onEdit, onDelete, editPending, editPendingId,
  deletePending, deletePendingId,
}: CommentItemProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body);

  const save = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (await onEdit(comment.id, draft)) setEditing(false);
  };

  return (
    <li className="comment-item">
      <strong>{displayName(comment.author)}</strong>{" "}
      <time dateTime={comment.created_at}>{new Date(comment.created_at).toLocaleString()}</time>
      {comment.edited_at && <span> (edited)</span>}
      {editing ? (
        <form className="comment-edit-form" onSubmit={save} aria-busy={editPending && editPendingId === comment.id}>
          <textarea
            aria-label="Edit comment"
            value={draft}
            maxLength={1000}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" disabled={editPending || draft.trim() === ""}>
            {editPending && editPendingId === comment.id ? "Saving…" : "Save"}
          </button>
          <button type="button" className="secondary-button" disabled={editPending} onClick={() => { setEditing(false); setDraft(comment.body); }}>
            Cancel
          </button>
        </form>
      ) : (
        <p>{comment.body}</p>
      )}
      {!editing && (canEdit || canDelete) && (
        <div className="comment-actions">
          {canEdit && <button type="button" className="secondary-button" disabled={editPending || deletePending} onClick={() => setEditing(true)}>Edit</button>}
          {canDelete && (
            <button
              type="button"
              className="danger-button"
              disabled={editPending || deletePending}
              onClick={() => { if (window.confirm("Delete this comment?")) onDelete(comment.id); }}
            >
              {deletePending && deletePendingId === comment.id ? "Deleting…" : "Delete"}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

interface CommentListProps {
  comments: EventComment[];
  currentUserId: number | undefined;
  isBoardOwner: boolean;
  onEdit: (id: number, body: string) => Promise<boolean>;
  onDelete: (id: number) => void;
  editPending: boolean;
  editPendingId?: number;
  deletePending: boolean;
  deletePendingId?: number;
}

export function CommentList({
  comments, currentUserId, isBoardOwner, onEdit, onDelete, editPending,
  editPendingId, deletePending, deletePendingId,
}: CommentListProps) {
  if (comments.length === 0) return <p>No comments yet.</p>;
  return (
    <ul className="comments-list">
      {comments.map((c) => (
        <CommentItem
          key={c.id}
          comment={c}
          canEdit={c.author.id === currentUserId}
          canDelete={c.author.id === currentUserId || isBoardOwner}
          onEdit={onEdit}
          onDelete={onDelete}
          editPending={editPending}
          editPendingId={editPendingId}
          deletePending={deletePending}
          deletePendingId={deletePendingId}
        />
      ))}
    </ul>
  );
}