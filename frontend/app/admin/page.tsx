"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import {
  adminActionIdea,
  deleteComment,
  getAdminComments,
  getAdminIdeas,
  getErrorMessage,
  getProfile,
  getToken,
  type CommentItem,
  type Idea,
} from "@/lib/api";

type Tab = "PENDING" | "APPROVED" | "OTHER" | "COMMENTS";

function formatDate(dateStr?: string | null) {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("PENDING");
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setAccessDenied(true);
      setError("Sign in with an administrator account to access this dashboard.");
      setLoading(false);
      return;
    }

    try {
      const profile = await getProfile(token);
      if (profile.role !== "ADMIN") {
        setAccessDenied(true);
        setError("Access denied: administrator permissions are required.");
        setLoading(false);
        return;
      }

      const [allIdeas, allComments] = await Promise.all([
        getAdminIdeas(token),
        getAdminComments(token),
      ]);
      setIdeas(allIdeas);
      setComments(allComments);
      setError("");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to load admin dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const token = getToken();
      if (!token) {
        if (!cancelled) {
          setAccessDenied(true);
          setError(
            "Sign in with an administrator account to access this dashboard."
          );
          setLoading(false);
        }
        return;
      }

      try {
        const profile = await getProfile(token);
        if (profile.role !== "ADMIN") {
          if (!cancelled) {
            setAccessDenied(true);
            setError("Access denied: administrator permissions are required.");
            setLoading(false);
          }
          return;
        }

        const [allIdeas, allComments] = await Promise.all([
          getAdminIdeas(token),
          getAdminComments(token),
        ]);
        if (!cancelled) {
          setIdeas(allIdeas);
          setComments(allComments);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Unable to load admin dashboard."));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAction(
    id: number,
    action: "approve" | "reject" | "archive" | "feature" | "unfeature"
  ) {
    const token = getToken();
    if (!token) return;

    setError("");
    try {
      await adminActionIdea(
        token,
        id,
        action,
        action === "reject" ? rejectReason : undefined
      );
      setRejectingId(null);
      setRejectReason("");
      await fetchDashboard();
    } catch (err: unknown) {
      setError(getErrorMessage(err, `Failed to ${action} idea.`));
    }
  }

  async function handleDeleteComment(commentId: number) {
    const token = getToken();
    if (!token) return;

    setError("");
    try {
      await deleteComment(token, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to remove comment."));
    }
  }

  const pendingIdeas = ideas.filter((i) => i.status === "PENDING");
  const approvedIdeas = ideas.filter((i) => i.status === "APPROVED");
  const otherIdeas = ideas.filter(
    (i) => i.status === "REJECTED" || i.status === "ARCHIVED"
  );

  const displayedIdeas =
    tab === "PENDING"
      ? pendingIdeas
      : tab === "APPROVED"
        ? approvedIdeas
        : otherIdeas;

  return (
    <AppShell title="Admin Dashboard" subtitle="Administration / Moderation">
      <div>
        <h1 className="text-2xl font-bold text-white">Administration</h1>
        <p className="mt-1 text-xs text-[#89958c]">
          Review proposals, pin or archive published ideas, and moderate
          community comments.
        </p>
      </div>

      {loading ? (
        <div className="mt-6 rounded-2xl border border-white/[0.07] bg-[#101411] p-10 text-center text-sm text-[#89958c]">
          Loading dashboard...
        </div>
      ) : accessDenied ? (
        <div className="mt-6 rounded-2xl border border-red-500/30 bg-[#101411] p-8 text-center">
          <h2 className="text-lg font-bold text-white">Access Restricted</h2>
          <p className="mt-2 text-sm text-red-300">{error}</p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-xl border border-white/10 px-5 py-2.5 text-xs text-white hover:bg-white/[0.05]"
          >
            Back to feed
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            {(
              [
                ["PENDING", `Pending (${pendingIdeas.length})`],
                ["APPROVED", `Published (${approvedIdeas.length})`],
                ["OTHER", `Rejected & Archived (${otherIdeas.length})`],
                ["COMMENTS", `Comments (${comments.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === key
                    ? "bg-[#b7f7cf] text-[#102017]"
                    : "border border-white/[0.08] text-[#929d94] hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {tab === "COMMENTS" ? (
            <div className="mt-6 space-y-3">
              {comments.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.07] bg-[#101411] p-10 text-center text-sm text-[#89958c]">
                  No comments to moderate.
                </div>
              ) : (
                comments.map((comment) => (
                  <article
                    key={comment.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#b7f7cf]">
                          {comment.user?.fullName ||
                            comment.user?.username ||
                            "Member"}
                        </span>
                        <span className="text-[#78847b]">on</span>
                        {comment.idea ? (
                          <Link
                            href={`/ideas/${comment.idea.id}`}
                            className="font-medium text-white hover:text-[#b7f7cf] hover:underline"
                          >
                            {comment.idea.title}
                          </Link>
                        ) : (
                          <span>Idea #{comment.ideaId}</span>
                        )}
                        <span className="text-[#78847b]">
                          · {formatDate(comment.createdAt)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteComment(comment.id)}
                        className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                      >
                        Delete comment
                      </button>
                    </div>
                    <p className="mt-3 text-sm text-[#d2dad4]">
                      {comment.content}
                    </p>
                  </article>
                ))
              )}
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {displayedIdeas.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.07] bg-[#101411] p-10 text-center text-sm text-[#89958c]">
                  No ideas in this section.
                </div>
              ) : (
                displayedIdeas.map((idea) => (
                  <article
                    key={idea.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#101411] p-5 md:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {idea.isFeatured && (
                          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-200">
                            Pinned
                          </span>
                        )}
                        <span className="rounded-md bg-[#b7f7cf]/10 px-2.5 py-1 text-[11px] font-semibold text-[#b7f7cf]">
                          {idea.category}
                        </span>
                        <span className="text-xs text-[#89958c]">
                          by @{idea.user?.username || "member"} ·{" "}
                          {formatDate(idea.createdAt)}
                        </span>
                      </div>

                      <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] font-semibold text-[#c1cbc4]">
                        {idea.status}
                      </span>
                    </div>

                    <Link href={`/ideas/${idea.id}`} className="block">
                      <h2 className="mt-3 text-lg font-semibold text-white hover:text-[#b7f7cf]">
                        {idea.title}
                      </h2>
                    </Link>

                    <p className="mt-2 text-sm leading-6 text-[#929d94]">
                      {idea.description}
                    </p>

                    {idea.rejectionReason && (
                      <p className="mt-3 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-xs text-red-200">
                        Rejection reason: {idea.rejectionReason}
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                      <span className="text-xs text-[#78847b]">
                        ▲ {idea._count?.votes ?? 0} votes · 💬{" "}
                        {idea._count?.comments ?? 0} comments
                      </span>

                      <div className="flex flex-wrap gap-2">
                        {idea.status !== "APPROVED" && (
                          <button
                            type="button"
                            onClick={() => handleAction(idea.id, "approve")}
                            className="rounded-lg bg-[#b7f7cf] px-3.5 py-2 text-xs font-bold text-[#102017] hover:bg-[#d0ffe0]"
                          >
                            Approve
                          </button>
                        )}

                        {idea.status === "PENDING" && (
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingId(
                                rejectingId === idea.id ? null : idea.id
                              );
                              setRejectReason("");
                            }}
                            className="rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                          >
                            Reject
                          </button>
                        )}

                        {idea.status === "APPROVED" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleAction(
                                  idea.id,
                                  idea.isFeatured ? "unfeature" : "feature"
                                )
                              }
                              className="rounded-lg border border-amber-400/35 bg-amber-400/10 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-400/20"
                            >
                              {idea.isFeatured ? "Unpin" : "Pin to top"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAction(idea.id, "archive")}
                              className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#c1cbc4] hover:bg-white/[0.06]"
                            >
                              Archive / Unpublish
                            </button>
                          </>
                        )}

                        <Link
                          href={`/ideas/${idea.id}`}
                          className="rounded-lg border border-white/10 px-3.5 py-2 text-xs text-[#9eb0a3] hover:text-white"
                        >
                          View details
                        </Link>
                      </div>
                    </div>

                    {rejectingId === idea.id && (
                      <div className="mt-4 flex flex-col gap-2 border-t border-white/[0.06] pt-4 sm:flex-row">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Reason for rejection (required)..."
                          className="flex-1 rounded-lg border border-white/15 bg-[#171d19] px-3 py-2 text-xs text-white outline-none focus:border-red-400/60"
                        />
                        <button
                          type="button"
                          onClick={() => handleAction(idea.id, "reject")}
                          className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
                        >
                          Confirm Reject
                        </button>
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
