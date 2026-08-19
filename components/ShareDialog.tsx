"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { User } from "@/lib/types";

export default function ShareDialog({
  documentId,
  currentUserId,
  sharedWith,
  onClose,
  onShared,
}: {
  documentId: string;
  currentUserId: string;
  sharedWith: User[];
  onClose: () => void;
  onShared: (sharedWith: User[]) => void;
}) {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    api.listUsers().then(setUsers).catch(() => setError("Could not load users."));
  }, []);

  const sharedIds = new Set(sharedWith.map((u) => u.id));
  const candidates = users.filter((u) => u.id !== currentUserId);

  async function handleShare(userId: string) {
    setBusyId(userId);
    setError(null);
    try {
      const doc = await api.shareDocument(documentId, userId);
      onShared(doc.shared_with);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not share document.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Share document</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            ✕
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <ul className="mt-4 space-y-1">
          {candidates.map((u) => {
            const already = sharedIds.has(u.id);
            return (
              <li key={u.id} className="flex items-center justify-between rounded-md px-2 py-2">
                <span className="text-sm text-slate-700">{u.name}</span>
                <button
                  onClick={() => handleShare(u.id)}
                  disabled={already || busyId === u.id}
                  className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  {already ? "Shared" : busyId === u.id ? "Sharing…" : "Share"}
                </button>
              </li>
            );
          })}
          {candidates.length === 0 && (
            <p className="px-2 py-2 text-sm text-slate-400">No other users to share with.</p>
          )}
        </ul>
      </div>
    </div>
  );
}
