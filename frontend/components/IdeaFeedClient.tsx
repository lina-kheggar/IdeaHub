"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CATEGORIES, getErrorMessage, getIdeas, type Idea } from "@/lib/api";
import IdeaCard from "./IdeaCard";

export default function IdeaFeedClient({
  fixedCategory,
  initialIdeas,
  showCategoryFilter = true,
  heading = "Community ideas",
  subheading = "Approved proposals from club members. Pinned ideas stay on top.",
}: {
  fixedCategory?: string;
  initialIdeas?: Idea[];
  showCategoryFilter?: boolean;
  heading?: string;
  subheading?: string;
}) {
  const [ideas, setIdeas] = useState<Idea[]>(initialIdeas ?? []);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState(fixedCategory || "All");
  const [sort, setSort] = useState<"recent" | "popular">("recent");
  const [loading, setLoading] = useState(!initialIdeas);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await getIdeas({
          search: debouncedSearch,
          category: fixedCategory || category,
          sort,
        });
        if (!cancelled) {
          setIdeas(data);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(getErrorMessage(err, "Unable to load ideas."));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, category, fixedCategory, sort]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">{heading}</h2>
          <p className="mt-1 text-xs text-[#7f8b82]">{subheading}</p>
        </div>

        <Link
          href="/ideas/new"
          className="rounded-xl bg-[#b7f7cf] px-4 py-2 text-xs font-bold text-[#102017] transition hover:bg-[#d0ffe0]"
        >
          + Submit an idea
        </Link>
      </div>

      {/* Search & Controls */}
      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search approved ideas by title or description..."
          className="w-full rounded-xl border border-white/10 bg-[#101411] px-4 py-2.5 text-sm text-white placeholder-[#6b776e] outline-none transition focus:border-[#b7f7cf]/50 md:max-w-sm"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSort("recent")}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              sort === "recent"
                ? "bg-[#b7f7cf] text-[#102017]"
                : "border border-white/[0.08] text-[#a0aaa2] hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            Recent
          </button>
          <button
            type="button"
            onClick={() => setSort("popular")}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              sort === "popular"
                ? "bg-[#b7f7cf] text-[#102017]"
                : "border border-white/[0.08] text-[#a0aaa2] hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            Most voted
          </button>
        </div>
      </div>

      {/* Category filter */}
      {showCategoryFilter && !fixedCategory && (
        <div className="mt-4 flex flex-wrap gap-2">
          {["All", ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                category === cat
                  ? "border border-[#b7f7cf]/40 bg-[#b7f7cf]/15 text-[#b7f7cf]"
                  : "border border-white/[0.08] text-[#929d94] hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="mt-5 space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-white/[0.07] bg-[#101411] p-10 text-center text-sm text-[#89958c]">
            Loading ideas...
          </div>
        ) : ideas.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.07] bg-[#101411] p-10 text-center">
            <h3 className="text-lg font-semibold text-white">No ideas found</h3>
            <p className="mt-2 text-sm text-[#89958c]">
              {debouncedSearch || (category !== "All" && !fixedCategory)
                ? "Try clearing your search or switching filters."
                : "Be the first to share an idea with the community."}
            </p>
          </div>
        ) : (
          ideas.map((idea) => <IdeaCard key={idea.id} idea={idea} />)
        )}
      </div>
    </div>
  );
}
