"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import AppShell from "@/components/AppShell";
import {
  getErrorMessage,
  getProfile,
  getToken,
  updateProfile,
  type UserProfile,
} from "@/lib/api";

export default function ProfilePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const token = getToken();
      if (!token) {
        setError("Please sign in to view and manage your profile.");
        setLoading(false);
        return;
      }

      try {
        const profile = await getProfile(token);
        setUser(profile);
        setUsername(profile.username || "");
        setFullName(profile.fullName || "");
        setBio(profile.bio || "");
        setAvatarUrl(profile.avatarUrl || "");
      } catch (err: unknown) {
        setError(getErrorMessage(err, "Unable to load profile."));
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const token = getToken();
    if (!token) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updated = await updateProfile(token, {
        username,
        fullName,
        bio,
        avatarUrl,
      });
      setUser(updated);
      setSuccess("Profile updated successfully.");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Unable to update profile."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title="My Profile" subtitle="Account / Profile">
      <div className="mx-auto max-w-2xl">
        {loading ? (
          <div className="rounded-2xl border border-white/[0.07] bg-[#101411] p-10 text-center text-sm text-[#89958c]">
            Loading profile...
          </div>
        ) : !user ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#101411] p-8 text-center">
            <h1 className="text-xl font-bold text-white">Sign in required</h1>
            <p className="mt-2 text-sm text-[#89958c]">{error}</p>
            <Link
              href="/login"
              className="mt-5 inline-block rounded-xl bg-[#b7f7cf] px-5 py-2.5 text-xs font-bold text-[#102017]"
            >
              Sign in
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/[0.08] bg-[#101411] p-6 md:p-8">
            <div className="flex flex-wrap items-center gap-4 border-b border-white/[0.07] pb-6">
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={user.username}
                  width={64}
                  height={64}
                  unoptimized
                  className="h-16 w-16 rounded-full border border-white/10 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#b7f7cf]/25 bg-[#b7f7cf]/10 text-xl font-bold text-[#b7f7cf]">
                  {(user.fullName || user.username).slice(0, 2).toUpperCase()}
                </div>
              )}

              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl font-bold text-white">
                    {user.fullName || user.username}
                  </h1>
                  <span className="rounded-full border border-[#b7f7cf]/25 bg-[#b7f7cf]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#b7f7cf]">
                    {user.role}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#89958c]">
                  @{user.username} · {user.email}
                </p>
              </div>
            </div>

            <form onSubmit={handleSave} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
                  Full name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your display name"
                  className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
                  Biography
                </label>
                <textarea
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell the community a bit about yourself..."
                  className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#9eb0a3]">
                  Profile picture URL
                </label>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.png"
                  className="w-full rounded-xl border border-white/10 bg-[#171d19] p-3 text-sm text-white outline-none focus:border-[#b7f7cf]/50"
                />
              </div>

              {error && <p className="text-sm text-red-400">{error}</p>}
              {success && <p className="text-sm text-[#b7f7cf]">{success}</p>}

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#b7f7cf] px-6 py-3 text-xs font-bold text-[#102017] transition hover:bg-[#d0ffe0] disabled:opacity-50"
              >
                {saving ? "Saving changes..." : "Save profile"}
              </button>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
