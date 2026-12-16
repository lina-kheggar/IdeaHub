"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getErrorMessage, loginUser, setToken } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      const data = await loginUser({ email, password });
      setToken(data.access_token);
      router.push("/");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to sign in."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#090b0a] p-6 text-white">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-block text-xs font-medium text-[#b7f7cf] hover:underline"
        >
          ← Back to IdeaHub
        </Link>

        <form
          onSubmit={handleLogin}
          className="rounded-2xl border border-white/10 bg-[#101411] p-8"
        >
          <h1 className="text-3xl font-bold text-white">Welcome back</h1>
          <p className="mt-2 text-sm text-[#89958c]">
            Sign in to propose ideas, vote, and join discussions.
          </p>

          <div className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
                Email
              </label>
              <input
                className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
                Password
              </label>
              <input
                className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 w-full rounded-xl bg-[#b7f7cf] p-3 text-sm font-bold text-[#102017] transition hover:bg-[#d0ffe0] disabled:opacity-50"
          >
            {busy ? "Signing in..." : "Sign in"}
          </button>

          <p className="mt-5 text-center text-sm text-[#89958c]">
            No account yet?{" "}
            <Link href="/register" className="font-semibold text-[#b7f7cf] hover:underline">
              Create one
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
