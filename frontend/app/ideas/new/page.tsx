"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import {
  CATEGORIES,
  createIdea,
  getErrorMessage,
  getProfile,
  getToken,
} from "@/lib/api";

export default function NewIdeaPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      const token = getToken();
      if (!token) {
        if (!cancelled) {
          setHasToken(false);
          setCheckingAuth(false);
        }
        return;
      }

      try {
        await getProfile(token);
        if (!cancelled) {
          setHasToken(true);
        }
      } catch {
        if (!cancelled) {
          setHasToken(false);
        }
      } finally {
        if (!cancelled) {
          setCheckingAuth(false);
        }
      }
    }

    void checkAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await createIdea(token, { title, description, category });
      router.push("/my-ideas");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to submit idea."));
      setBusy(false);
    }
  }

  return (
    <AppShell title="Propose an Idea" subtitle="Workspace / New Proposal">
      <div className="mx-auto max-w-2xl">
        {checkingAuth ? (
          <div className="rounded-2xl border border-white/[0.07] bg-[#101411] p-10 text-center text-sm text-[#89958c]">
            Loading...
          </div>
        ) : !hasToken ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#101411] p-8 text-center">
            <h1 className="text-xl font-bold text-white">Sign in required</h1>
            <p className="mt-2 text-sm text-[#89958c]">
              You need a member account to propose an idea.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-block rounded-xl bg-[#b7f7cf] px-5 py-2.5 text-xs font-bold text-[#102017]"
            >
              Sign in
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/[0.08] bg-[#101411] p-6 md:p-8">
            <h1 className="text-2xl font-bold text-white">Submit an Idea</h1>
            <p className="mt-1.5 text-xs text-[#89958c]">
              New proposals start as Pending and become visible once approved by
              an administrator.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
                  Idea title
                </label>
                <input
                  className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                  placeholder="e.g. Monthly Open-Source Hackathon"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
                  Category
                </label>
                <select
                  className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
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
                  className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                  placeholder="Describe the goal, who it benefits, and how it could work..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={6}
                />
              </div>

              {error && <p className="text-sm text-red-400">{error}</p>}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#b7f7cf] px-6 py-3 text-xs font-bold text-[#102017] transition hover:bg-[#d0ffe0] disabled:opacity-50"
                >
                  {busy ? "Submitting..." : "Submit for review"}
                </button>
                <Link
                  href="/"
                  className="rounded-xl border border-white/10 px-5 py-3 text-xs text-[#a0aaa2] hover:text-white"
                >
                  Cancel
                </Link>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
