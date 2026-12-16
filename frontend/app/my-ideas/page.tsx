"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import {
  deleteIdea,
  getErrorMessage,
  getMyIdeas,
  getToken,
  type Idea,
  type IdeaStatus,
} from "@/lib/api";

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

export default function MyIdeasPage() {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [filter, setFilter] = useState<"ALL" | IdeaStatus>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchMine() {
      const token = getToken();
      if (!token) {
        if (!cancelled) {
          setNeedsAuth(true);
          setError("Please sign in to track your submitted ideas.");
          setLoading(false);
        }
        return;
      }

      try {
        const data = await getMyIdeas(token);
        if (!cancelled) {
          setIdeas(data);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Unable to load your ideas."));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void fetchMine();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleWithdraw(ideaId: number) {
    const token = getToken();
    if (!token) return;

    try {
      await deleteIdea(token, ideaId);
      setIdeas((prev) => prev.filter((item) => item.id !== ideaId));
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to withdraw idea."));
    }
  }

  const filteredIdeas =
    filter === "ALL"
      ? ideas
      : ideas.filter((idea) => idea.status === filter);

  return (
    <AppShell title="My Ideas" subtitle="Workspace / My Ideas">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">My submissions</h1>
          <p className="mt-1 text-xs text-[#89958c]">
            Track approval status, read feedback, edit or withdraw your
            proposals.
          </p>
        </div>

        <Link
          href="/ideas/new"
          className="rounded-xl bg-[#b7f7cf] px-4 py-2.5 text-xs font-bold text-[#102017] transition hover:bg-[#d0ffe0]"
        >
          + Propose new idea
        </Link>
      </div>

      {!needsAuth && (
        <div className="mt-6 flex flex-wrap gap-2">
          {(["ALL", "PENDING", "APPROVED", "REJECTED", "ARCHIVED"] as const).map(
            (status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  filter === status
                    ? "bg-[#b7f7cf] text-[#102017]"
                    : "border border-white/[0.08] text-[#929d94] hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                {status}
                {status === "ALL"
                  ? ` (${ideas.length})`
                  : ` (${ideas.filter((i) => i.status === status).length})`}
              </button>
            )
          )}
        </div>
      )}

      {loading ? (
        <div className="mt-6 rounded-2xl border border-white/[0.07] bg-[#101411] p-10 text-center text-sm text-[#89958c]">
          Loading your ideas...
        </div>
      ) : needsAuth ? (
        <div className="mt-6 rounded-2xl border border-white/[0.08] bg-[#101411] p-8 text-center">
          <p className="text-sm text-[#c1cbc4]">{error}</p>
          <Link
            href="/login"
            className="mt-4 inline-block rounded-xl bg-[#b7f7cf] px-5 py-2.5 text-xs font-bold text-[#102017]"
          >
            Sign in
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {error && <p className="text-sm text-red-400">{error}</p>}

          {filteredIdeas.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.07] bg-[#101411] p-10 text-center">
              <p className="text-sm text-[#89958c]">
                {ideas.length === 0
                  ? "You haven't submitted any ideas yet."
                  : "No ideas match this status filter."}
              </p>
            </div>
          ) : (
            filteredIdeas.map((idea) => (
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
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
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

                <Link href={`/ideas/${idea.id}`} className="block">
                  <h2 className="mt-4 text-lg font-semibold text-white hover:text-[#b7f7cf]">
                    {idea.title}
                  </h2>
                </Link>

                <p className="mt-2 text-sm leading-6 text-[#929d94]">
                  {idea.description}
                </p>

                {idea.status === "REJECTED" && idea.rejectionReason && (
                  <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-red-300">
                      Rejection reason
                    </p>
                    <p className="mt-1 text-sm text-red-200">
                      {idea.rejectionReason}
                    </p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4 text-xs text-[#78847b]">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>Submitted {formatDate(idea.createdAt)}</span>
                    {idea.publishedAt && (
                      <span>· Published {formatDate(idea.publishedAt)}</span>
                    )}
                    <span>· ▲ {idea._count?.votes ?? 0} votes</span>
                    <span>· 💬 {idea._count?.comments ?? 0} comments</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <Link
                      href={`/ideas/${idea.id}`}
                      className="font-semibold text-[#b7f7cf] hover:underline"
                    >
                      {idea.status === "REJECTED"
                        ? "Edit & Resubmit →"
                        : "Open / Edit →"}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleWithdraw(idea.id)}
                      className="text-red-400 hover:text-red-300"
                    >
                      Withdraw
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}
    </AppShell>
  );
}
