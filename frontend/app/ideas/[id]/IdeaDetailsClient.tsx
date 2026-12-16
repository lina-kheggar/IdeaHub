"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import {
  adminActionIdea,
  getErrorMessage,
  getIdeaById,
  getProfile,
  getToken,
  type Idea,
  type UserProfile,
} from "@/lib/api";
import Discussion from "./Discussion";
import IdeaActions from "./IdeaActions";
import Vote from "./vote";

function formatDate(dateStr?: string | null) {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export default function IdeaDetailsClient({ ideaId }: { ideaId: number }) {
  const [idea, setIdea] = useState<Idea | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [adminError, setAdminError] = useState("");

  const fetchDetails = useCallback(async () => {
    if (!Number.isFinite(ideaId)) {
      setError("Invalid idea ID.");
      setLoading(false);
      return;
    }

    const token = getToken();
    try {
      const [ideaData, profileData] = await Promise.all([
        getIdeaById(ideaId, token),
        token ? getProfile(token).catch(() => null) : Promise.resolve(null),
      ]);
      setIdea(ideaData);
      setCurrentUser(profileData);
      setError("");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Idea not found or access denied."));
    } finally {
      setLoading(false);
    }
  }, [ideaId]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      if (!Number.isFinite(ideaId)) {
        if (!cancelled) {
          setError("Invalid idea ID.");
          setLoading(false);
        }
        return;
      }

      const token = getToken();
      try {
        const [ideaData, profileData] = await Promise.all([
          getIdeaById(ideaId, token),
          token ? getProfile(token).catch(() => null) : Promise.resolve(null),
        ]);
        if (!cancelled) {
          setIdea(ideaData);
          setCurrentUser(profileData);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Idea not found or access denied."));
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
  }, [ideaId]);

  async function handleAdminAction(
    action: "approve" | "reject" | "archive" | "feature" | "unfeature"
  ) {
    const token = getToken();
    if (!token || !idea) return;

    setAdminError("");
    try {
      await adminActionIdea(
        token,
        idea.id,
        action,
        action === "reject" ? rejectReason : undefined
      );
      setShowRejectBox(false);
      setRejectReason("");
      await fetchDetails();
    } catch (err: unknown) {
      setAdminError(getErrorMessage(err, "Action failed."));
    }
  }

  const isAuthor = Boolean(
    currentUser && idea && currentUser.id === idea.userId
  );
  const isAdmin = currentUser?.role === "ADMIN";

  return (
    <AppShell
      title={idea ? idea.title : "Idea Details"}
      subtitle="Community / Idea Details"
    >
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="text-sm font-medium text-[#b7f7cf] hover:underline"
          >
            ← Back to IdeaHub
          </Link>
          {isAuthor && (
            <Link
              href="/my-ideas"
              className="text-xs text-[#929d94] hover:text-white"
            >
              View My Ideas →
            </Link>
          )}
        </div>

        {loading ? (
          <div className="mt-8 rounded-2xl border border-white/[0.07] bg-[#101411] p-10 text-center text-sm text-[#89958c]">
            Loading idea...
          </div>
        ) : error || !idea ? (
          <div className="mt-8 rounded-2xl border border-red-500/30 bg-[#101411] p-8 text-center">
            <h1 className="text-xl font-bold text-white">Idea unavailable</h1>
            <p className="mt-2 text-sm text-red-300">
              {error || "This idea does not exist or is not public."}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/"
                className="rounded-xl border border-white/10 px-4 py-2 text-xs text-white hover:bg-white/[0.05]"
              >
                Go to feed
              </Link>
              {!currentUser && (
                <Link
                  href="/login"
                  className="rounded-xl bg-[#b7f7cf] px-4 py-2 text-xs font-bold text-[#102017]"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        ) : (
          <>
            <article className="mt-6 rounded-2xl border border-white/[0.07] bg-[#101411] p-6 md:p-10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {idea.isFeatured && (
                    <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                      Pinned
                    </span>
                  )}
                  <span className="rounded-md bg-[#b7f7cf]/10 px-3 py-1 text-xs font-semibold text-[#b7f7cf]">
                    {idea.category}
                  </span>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    idea.status === "APPROVED"
                      ? "border border-emerald-400/20 bg-emerald-400/10 text-emerald-300"
                      : idea.status === "PENDING"
                        ? "border border-amber-400/25 bg-amber-400/10 text-amber-200"
                        : idea.status === "REJECTED"
                          ? "border border-red-400/25 bg-red-400/10 text-red-300"
                          : "border border-white/15 bg-white/5 text-[#a0aaa2]"
                  }`}
                >
                  {idea.status}
                </span>
              </div>

              <h1 className="mt-6 text-2xl font-bold text-white md:text-3xl">
                {idea.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#89958c]">
                <span>
                  Proposed by{" "}
                  <strong className="text-[#e8eee9]">
                    {idea.user?.fullName || idea.user?.username || "Member"}
                  </strong>
                  {idea.user?.username ? ` (@${idea.user.username})` : ""}
                </span>
                <span>·</span>
                <span>
                  {idea.publishedAt
                    ? `Published ${formatDate(idea.publishedAt)}`
                    : `Submitted ${formatDate(idea.createdAt)}`}
                </span>
              </div>

              {idea.status === "REJECTED" && idea.rejectionReason && (
                <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-red-300">
                    Rejection reason
                  </p>
                  <p className="mt-1 text-sm text-red-200">
                    {idea.rejectionReason}
                  </p>
                </div>
              )}

              <p className="mt-6 whitespace-pre-wrap text-sm leading-7 text-[#c1cbc4]">
                {idea.description}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-5 text-xs text-[#78847b]">
                <span>Idea #{idea.id}</span>
                <span>
                  {idea._count?.votes ?? 0} votes ·{" "}
                  {idea._count?.comments ?? 0} comments
                </span>
              </div>
            </article>

            {isAdmin && (
              <div className="mt-6 rounded-2xl border border-amber-400/25 bg-amber-400/[0.04] p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-200">
                  Admin Review Controls
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {idea.status !== "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => handleAdminAction("approve")}
                      className="rounded-lg bg-[#b7f7cf] px-4 py-2 text-xs font-bold text-[#102017] hover:bg-[#d0ffe0]"
                    >
                      Approve & Publish
                    </button>
                  )}
                  {idea.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => setShowRejectBox((v) => !v)}
                      className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                    >
                      Reject
                    </button>
                  )}
                  {idea.status === "APPROVED" && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          handleAdminAction(
                            idea.isFeatured ? "unfeature" : "feature"
                          )
                        }
                        className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-400/20"
                      >
                        {idea.isFeatured ? "Unpin idea" : "Pin to top"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAdminAction("archive")}
                        className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#c1cbc4] hover:bg-white/[0.06]"
                      >
                        Archive / Unpublish
                      </button>
                    </>
                  )}
                </div>

                {showRejectBox && (
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Enter rejection reason (required)..."
                      className="flex-1 rounded-lg border border-white/15 bg-[#101411] px-3 py-2 text-xs text-white outline-none focus:border-red-400/60"
                    />
                    <button
                      type="button"
                      onClick={() => handleAdminAction("reject")}
                      className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
                    >
                      Confirm Reject
                    </button>
                  </div>
                )}

                {adminError && (
                  <p className="mt-2 text-xs text-red-400">{adminError}</p>
                )}
              </div>
            )}

            <IdeaActions
              idea={idea}
              isAuthor={isAuthor}
              isAdmin={Boolean(isAdmin)}
              onUpdated={(updated) => setIdea(updated)}
            />

            <Vote
              key={`${idea.id}-${Boolean(idea.hasVoted)}-${idea._count?.votes ?? 0}`}
              ideaId={idea.id}
              initialVoted={Boolean(idea.hasVoted)}
              initialCount={idea._count?.votes ?? 0}
              status={idea.status}
            />

            <Discussion
              ideaId={idea.id}
              status={idea.status}
              currentUser={currentUser}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}
