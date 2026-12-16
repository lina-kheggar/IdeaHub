"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import IdeaFeedClient from "@/components/IdeaFeedClient";
import { getStats, type CommunityStats } from "@/lib/api";

export default function Home() {
  const [stats, setStats] = useState<CommunityStats | null>(null);

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch(() => setStats({ ideasCount: 0, votesCount: 0, contributorsCount: 0 }));
  }, []);

  return (
    <AppShell title="IdeaHub Community" subtitle="Community / Overview">
      {/* INTRO */}
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#b7f7cf]">
            The idea space
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
            Discover what&apos;s{" "}
            <span className="text-[#b7f7cf]">possible.</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-6 text-[#89958c]">
            Explore approved ideas from your community, vote on projects you
            want to see built, and join the discussion.
          </p>
        </div>

        <Link
          href="/ideas/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#b7f7cf] px-5 py-3 text-sm font-bold text-[#102017] transition hover:bg-[#d0ffe0]"
        >
          <span className="text-lg leading-none">+</span>
          Submit an idea
        </Link>
      </div>

      {/* LIVE STATS */}
      <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          [stats ? String(stats.ideasCount) : "—", "Approved ideas"],
          [stats ? String(stats.votesCount) : "—", "Community votes"],
          [stats ? String(stats.contributorsCount) : "—", "Registered members"],
        ].map(([number, label]) => (
          <div
            key={label}
            className="rounded-2xl border border-white/[0.07] bg-[#101411] p-5"
          >
            <p className="text-2xl font-bold tracking-tight text-white">
              {number}
            </p>
            <p className="mt-1 text-xs text-[#7f8b82]">{label}</p>
          </div>
        ))}
      </div>

      {/* PUBLIC FEED */}
      <div className="mt-12">
        <IdeaFeedClient />
      </div>
    </AppShell>
  );
}
