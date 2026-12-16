"use client";

import Link from "next/link";
import type { Idea } from "@/lib/api";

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

export default function IdeaCard({ idea }: { idea: Idea }) {
  const votesCount = idea._count?.votes ?? 0;
  const commentsCount = idea._count?.comments ?? 0;
  const authorName =
    idea.user?.fullName || idea.user?.username || "Community member";
  const displayDate = formatDate(idea.publishedAt || idea.createdAt);

  return (
    <article className="group rounded-2xl border border-white/[0.07] bg-[#101411] p-5 transition hover:border-[#b7f7cf]/30 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {idea.isFeatured && (
            <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
              Pinned
            </span>
          )}
          <span className="rounded-md bg-[#b7f7cf]/10 px-2.5 py-1 text-[11px] font-semibold text-[#b7f7cf]">
            {idea.category}
          </span>
        </div>

        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/[0.06] px-2.5 py-1 text-[10px] font-medium text-emerald-300">
          {idea.status}
        </span>
      </div>

      <Link href={`/ideas/${idea.id}`} className="block">
        <h3 className="mt-4 text-base font-semibold tracking-tight text-[#e8eee9] transition group-hover:text-[#b7f7cf] md:text-lg">
          {idea.title}
        </h3>
      </Link>

      <p className="mt-2 line-clamp-3 max-w-3xl text-sm leading-6 text-[#89958c]">
        {idea.description}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4 text-xs text-[#78847b]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-[#b5c0b8]">{authorName}</span>
          {idea.user?.username && (
            <span>@{idea.user.username}</span>
          )}
          {displayDate && (
            <>
              <span>·</span>
              <span>{displayDate}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-4 font-medium text-[#9eb0a3]">
          <span>▲ {votesCount} {votesCount === 1 ? "vote" : "votes"}</span>
          <span>💬 {commentsCount} {commentsCount === 1 ? "comment" : "comments"}</span>
          <Link
            href={`/ideas/${idea.id}`}
            className="text-[#b7f7cf] hover:underline"
          >
            Open →
          </Link>
        </div>
      </div>
    </article>
  );
}
