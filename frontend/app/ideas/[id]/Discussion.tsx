"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  createComment,
  deleteComment,
  getComments,
  getErrorMessage,
  getToken,
  updateComment,
  type CommentItem,
  type IdeaStatus,
  type UserProfile,
} from "@/lib/api";

function formatDate(dateStr: string) {
  try {
    return new Date(dateStr).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function Discussion({
  ideaId,
  status,
  currentUser,
}: {
  ideaId: number;
  status: IdeaStatus;
  currentUser: UserProfile | null;
}) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchComments() {
      try {
        const data = await getComments(ideaId, getToken());
        if (!cancelled) {
          setComments(data);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Unable to load comments."));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchComments();
    return () => {
      cancelled = true;
    };
  }, [ideaId]);

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    const token = getToken();
    if (!token) {
      setError("Please sign in to post a comment.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const created = await createComment(token, ideaId, content);
      setComments((prev) => [created, ...prev]);
      setContent("");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to post comment."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(commentId: number) {
    const token = getToken();
    if (!token) return;

    setError("");
    try {
      const updated = await updateComment(token, commentId, editContent);
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? updated : c))
      );
      setEditingId(null);
      setEditContent("");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to update comment."));
    }
  }

  async function handleDelete(commentId: number) {
    const token = getToken();
    if (!token) return;

    setError("");
    try {
      await deleteComment(token, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to delete comment."));
    }
  }

  const canComment = status === "APPROVED";

  return (
    <section className="mt-8 rounded-2xl border border-white/10 bg-[#101411] p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">
          Discussion ({comments.length})
        </h2>
      </div>

      {canComment ? (
        currentUser ? (
          <form onSubmit={handleAddComment} className="mt-5">
            <textarea
              className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white placeholder-[#6b776e] outline-none focus:border-[#b7f7cf]/50"
              placeholder="Share your thoughts on this idea..."
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
            <button
              type="submit"
              disabled={submitting}
              className="mt-3 rounded-xl bg-[#b7f7cf] px-5 py-2 text-xs font-bold text-[#102017] transition hover:bg-[#d0ffe0] disabled:opacity-50"
            >
              {submitting ? "Posting..." : "Post comment"}
            </button>
          </form>
        ) : (
          <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#141a16] p-4 text-sm text-[#929d94]">
            Want to participate in the discussion?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#b7f7cf] hover:underline"
            >
              Sign in
            </Link>{" "}
            or{" "}
            <Link
              href="/register"
              className="font-semibold text-[#b7f7cf] hover:underline"
            >
              create an account
            </Link>
            .
          </div>
        )
      ) : (
        <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#141a16] p-4 text-xs text-[#929d94]">
          New comments are disabled because this idea is currently{" "}
          {status.toLowerCase()}.
        </div>
      )}

      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

      <div className="mt-6 space-y-3">
        {loading ? (
          <p className="text-sm text-[#89958c]">Loading comments...</p>
        ) : comments.length === 0 ? (
          <p className="text-sm text-[#89958c]">
            No comments yet. Start the conversation!
          </p>
        ) : (
          comments.map((comment) => {
            const isAuthor = currentUser?.id === comment.userId;
            const isAdmin = currentUser?.role === "ADMIN";
            const isEditing = editingId === comment.id;

            return (
              <article
                key={comment.id}
                className="rounded-xl border border-white/[0.06] bg-[#161c18] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#b7f7cf]">
                      {comment.user?.fullName ||
                        comment.user?.username ||
                        "Member"}
                    </span>
                    {comment.user?.username && (
                      <span className="text-[#78847b]">
                        @{comment.user.username}
                      </span>
                    )}
                    <span className="text-[#66736a]">·</span>
                    <span className="text-[#78847b]">
                      {formatDate(comment.createdAt)}
                    </span>
                  </div>

                  {(isAuthor || isAdmin) && !isEditing && (
                    <div className="flex items-center gap-3 text-xs">
                      {isAuthor && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(comment.id);
                            setEditContent(comment.content);
                          }}
                          className="text-[#9eb0a3] hover:text-white"
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(comment.id)}
                        className="text-red-400 hover:text-red-300"
                      >
                        {isAdmin && !isAuthor ? "Remove (Admin)" : "Delete"}
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-3 space-y-2">
                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      rows={3}
                      className="w-full rounded-lg border border-white/10 bg-[#0d110e] p-2.5 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(comment.id)}
                        className="rounded-lg bg-[#b7f7cf] px-3 py-1.5 text-xs font-bold text-[#102017]"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditContent("");
                        }}
                        className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-[#a0aaa2]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#d2dad4]">
                    {comment.content}
                  </p>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
