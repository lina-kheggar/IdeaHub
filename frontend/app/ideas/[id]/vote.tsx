"use client";

import { useState } from "react";
import Link from "next/link";
import {
  getErrorMessage,
  getToken,
  toggleVote,
  type IdeaStatus,
} from "@/lib/api";

export default function Vote({
  ideaId,
  initialVoted = false,
  initialCount = 0,
  status,
}: {
  ideaId: number;
  initialVoted?: boolean;
  initialCount?: number;
  status: IdeaStatus;
}) {
  const [voted, setVoted] = useState(initialVoted);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleVote() {
    const token = getToken();
    if (!token) {
      setError("Please sign in to vote on ideas.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const result = await toggleVote(token, ideaId, voted);
      setVoted(result.voted);
      setCount(result.voteCount);
      setMessage(result.voted ? "Vote recorded." : "Vote withdrawn.");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to update vote."));
    } finally {
      setBusy(false);
    }
  }

  const canVote = status === "APPROVED";

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.07] bg-[#101411] p-5">
      <div>
        <p className="text-sm font-semibold text-white">
          Community Support · {count} {count === 1 ? "vote" : "votes"}
        </p>
        <p className="mt-1 text-xs text-[#89958c]">
          {canVote
            ? voted
              ? "You voted for this idea. Click to withdraw your vote."
              : "Support this proposal with an upvote."
            : "Voting is only available on approved ideas."}
        </p>
        {message && <p className="mt-2 text-xs text-[#b7f7cf]">{message}</p>}
        {error && (
          <p className="mt-2 text-xs text-red-400">
            {error}{" "}
            {error.includes("sign in") && (
              <Link href="/login" className="text-[#b7f7cf] underline">
                Sign in
              </Link>
            )}
          </p>
        )}
      </div>

      <button
        type="button"
        disabled={!canVote || busy}
        onClick={handleVote}
        className={`rounded-xl px-5 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          voted
            ? "border border-[#b7f7cf]/40 bg-[#b7f7cf]/15 text-[#b7f7cf] hover:bg-[#b7f7cf]/25"
            : "bg-[#b7f7cf] text-[#102017] hover:bg-[#d0ffe0]"
        }`}
      >
        {busy
          ? "Saving..."
          : voted
            ? `▲ Voted (${count})`
            : `▲ Upvote (${count})`}
      </button>
    </div>
  );
}
