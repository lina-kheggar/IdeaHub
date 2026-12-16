"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getErrorMessage, registerUser } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      await registerUser({
        username,
        email,
        password,
        ...(fullName.trim() ? { fullName: fullName.trim() } : {}),
      });
      router.push("/login");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to create account."));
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
          onSubmit={handleRegister}
          className="rounded-2xl border border-white/10 bg-[#101411] p-8"
        >
          <h1 className="text-3xl font-bold text-white">Create account</h1>
          <p className="mt-2 text-sm text-[#89958c]">
            Join IdeaHub as a community member.
          </p>

          <div className="mt-7 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
                Full name (optional)
              </label>
              <input
                className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                placeholder="Sara Benali"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
                Username
              </label>
              <input
                className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                placeholder="sara"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
                Email
              </label>
              <input
                className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                type="email"
                placeholder="sara@example.com"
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
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
          </div>

          {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="mt-6 w-full rounded-xl bg-[#b7f7cf] p-3 text-sm font-bold text-[#102017] transition hover:bg-[#d0ffe0] disabled:opacity-50"
          >
            {busy ? "Creating account..." : "Sign up"}
          </button>

          <p className="mt-5 text-center text-sm text-[#89958c]">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-[#b7f7cf] hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
