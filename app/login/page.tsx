"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";

export default function LoginPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    api
      .listUsers()
      .then(setUsers)
      .catch(() => setError("Could not reach the server. Is the backend running?"));
  }, []);

  async function handleLogin(userId: string) {
    setError(null);
    setPendingId(userId);
    try {
      await api.login(userId);
      router.push("/");
    } catch {
      setError("Login failed. Please try again.");
      setPendingId(null);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">Docs</h1>
        <p className="mt-1 text-sm text-slate-500">
          Pick a user to continue. This demo uses seeded accounts instead of passwords.
        </p>

        {error && (
          <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <div className="mt-6 space-y-2">
          {users.map((u) => (
            <button
              key={u.id}
              onClick={() => handleLogin(u.id)}
              disabled={pendingId !== null}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 disabled:opacity-50"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                {u.name.charAt(0)}
              </span>
              {pendingId === u.id ? `Signing in as ${u.name}...` : u.name}
            </button>
          ))}
          {users.length === 0 && !error && (
            <p className="text-sm text-slate-400">Loading users…</p>
          )}
        </div>
      </div>
    </main>
  );
}
