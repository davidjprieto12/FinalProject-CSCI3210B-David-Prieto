import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BoardCard } from "../components/BoardCard";
import { SingleFieldForm } from "../components/SingleFieldForm";
import { useBoards, useCreateBoard, useJoinBoard } from "../hooks/useBoards";
import { parseApiError } from "../utils/errors";
import { Spinner } from "../components/Spinner";

export function BoardsPage() {
  const navigate = useNavigate();
  const { data, isLoading, isFetching, isError, refetch } = useBoards();
  const createBoard = useCreateBoard();
  const joinBoard = useJoinBoard();
  const [createError, setCreateError] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  const handleCreate = async (name: string): Promise<boolean> => {
    setCreateError(null);
    try {
      const board = await createBoard.mutateAsync({ name });
      navigate(`/boards/${board.id}`);
      return true;
    } catch (e) {
      const parsed = parseApiError(e);
      setCreateError(parsed.fields.name?.[0] ?? parsed.message);
      return false;
    }
  };

  const handleJoin = async (code: string): Promise<boolean> => {
    setJoinError(null);
    try {
      const board = await joinBoard.mutateAsync({ invite_code: code });
      navigate(`/boards/${board.id}`);
      return true;
    } catch (e) {
      setJoinError(parseApiError(e).fields.invite_code?.[0] ?? null);
      return false;
    }
  };

  return (
    <main className="boards-page" id="main-content" tabIndex={-1} aria-busy={isLoading || isFetching}>
      <h1>Your boards</h1>

      {isLoading && <Spinner />}
      {isError && (
        <div className="retry-block" id="boards-load-error" role="alert">
          <p>Couldn't load your boards.</p>
          <button type="button" disabled={isFetching} onClick={() => refetch()}>
            {isFetching ? "Retrying…" : "Try again"}
          </button>
        </div>
      )}
      {data && data.length === 0 && (
        <section className="onboarding-card" aria-label="Get started">
          <h2>Welcome! Let's get you started</h2>
          <ol className="onboarding-steps">
            <li>Create a board below, or join a friend's with the invite code they gave you.</li>
            <li>Share your board's invite code so friends can join.</li>
            <li>Add the first event and move it from Idea to Confirmed.</li>
          </ol>
        </section>
      )}
      {data && data.length > 0 && (
        <ul className="boards-list">
          {data.map((board) => (
            <BoardCard key={board.id} board={board} />
          ))}
        </ul>
      )}

      <div className="board-form-grid">
        <section className="board-form-section" aria-label="Create a board">
          <h2>Create a board</h2>
          <SingleFieldForm
            id="board-name"
            label="Board name"
            buttonLabel="Create"
            maxLength={60}
            onSubmit={handleCreate}
            submitting={createBoard.isPending}
            error={createError}
            pendingLabel="Creating…"
          />
        </section>

        <section className="board-form-section" aria-label="Join a board">
          <h2>Join a board</h2>
          <SingleFieldForm
            id="invite-code"
            label="Invite code"
            buttonLabel="Join"
            maxLength={64}
            onSubmit={handleJoin}
            submitting={joinBoard.isPending}
            error={joinError}
            pendingLabel="Joining…"
          />
        </section>
      </div>
    </main>
  );
}