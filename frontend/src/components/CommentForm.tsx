import { useState, type SubmitEvent } from "react";
import { FieldError } from "./FieldError";
import { fieldErrorAttributes } from "../utils/errors";

interface CommentFormProps {
  onSubmit: (body: string) => Promise<boolean>;
  submitting: boolean;
  error: string | null;
}

export function CommentForm({ onSubmit, submitting, error }: CommentFormProps) {
  const [body, setBody] = useState("");

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (await onSubmit(body)) setBody("");
  };

  return (
    <form onSubmit={handleSubmit} aria-busy={submitting}>
      <label htmlFor="comment-body">Add a comment</label>
      <textarea
        id="comment-body"
        {...fieldErrorAttributes("comment-body", error)}
        value={body}
        maxLength={1000}
        onChange={(e) => setBody(e.target.value)}
      />
      <FieldError fieldId="comment-body" message={error} />
      <button type="submit" disabled={submitting || body.trim() === ""}>
        {submitting ? "Posting…" : "Post"}
      </button>
    </form>
  );
}