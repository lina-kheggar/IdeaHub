"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CATEGORIES,
  deleteIdea,
  getErrorMessage,
  getToken,
  updateIdea,
  type Idea,
} from "@/lib/api";

export default function IdeaActions({
  idea,
  isAuthor,
  isAdmin,
  onUpdated,
}: {
  idea: Idea;
  isAuthor: boolean;
  isAdmin: boolean;
  onUpdated: (updated: Idea) => void;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [title, setTitle] = useState(idea.title);
  const [description, setDescription] = useState(idea.description);
  const [category, setCategory] = useState(idea.category);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!isAuthor && !isAdmin) {
    return null;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const token = getToken();
    if (!token) return;

    setBusy(true);
    setError("");
    try {
      const updated = await updateIdea(token, idea.id, {
        title,
        description,
        category,
      });
      setEditing(false);
      onUpdated({
        ...idea,
        ...updated,
      });
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to update idea."));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    const token = getToken();
    if (!token) return;

    setBusy(true);
    setError("");
    try {
      await deleteIdea(token, idea.id);
      router.push(isAuthor ? "/my-ideas" : "/admin");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to delete idea."));
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 rounded-2xl border border-white/[0.08] bg-[#101411] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#929d94]">
            {isAuthor ? "Manage your idea" : "Moderator actions"}
          </p>
          {isAuthor && idea.status === "APPROVED" && (
            <p className="mt-1 text-xs text-amber-300/90">
              Note: Editing a published idea returns it to Pending for admin re-approval.
            </p>
          )}
          {isAuthor && idea.status === "REJECTED" && (
            <p className="mt-1 text-xs text-[#b7f7cf]">
              Update your proposal below to resubmit it for review.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {isAuthor && (
            <button
              type="button"
              onClick={() => {
                setTitle(idea.title);
                setDescription(idea.description);
                setCategory(idea.category);
                setEditing((v) => !v);
                setError("");
              }}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.06]"
            >
              {editing
                ? "Close editor"
                : idea.status === "REJECTED"
                  ? "Edit & Resubmit"
                  : "Edit idea"}
            </button>
          )}

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
            >
              {isAuthor ? "Withdraw / Delete" : "Delete idea"}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-50"
              >
                {busy ? "Deleting..." : "Confirm delete"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-lg border border-white/15 px-3 py-2 text-xs text-[#a0aaa2]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {editing && isAuthor && (
        <form onSubmit={handleSave} className="mt-5 space-y-4 border-t border-white/[0.07] pt-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={5}
              className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#b7f7cf] px-5 py-2.5 text-xs font-bold text-[#102017] transition hover:bg-[#d0ffe0] disabled:opacity-50"
          >
            {busy ? "Saving..." : "Save & submit for review"}
          </button>
        </form>
      )}

      {error && <p className="mt-3 text-xs text-red-400">{error}</p>}
    </div>
  );
}
