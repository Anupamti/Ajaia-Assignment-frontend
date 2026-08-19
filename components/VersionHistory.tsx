"use client";

import { useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { DocumentDetail, VersionDetail, VersionListItem } from "@/lib/types";

export default function VersionHistory({
  documentId,
  onClose,
  onRestored,
}: {
  documentId: string;
  onClose: () => void;
  onRestored: (doc: DocumentDetail) => void;
}) {
  const [versions, setVersions] = useState<VersionListItem[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [preview, setPreview] = useState<VersionDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    api
      .listVersions(documentId)
      .then((list) => {
        setVersions(list);
        if (list.length > 0) setSelectedId(list[0].id);
      })
      .catch(() => setError("Could not load version history."));
  }, [documentId]);

  useEffect(() => {
    if (!selectedId) return;
    api
      .getVersion(documentId, selectedId)
      .then(setPreview)
      .catch(() => setError("Could not load that version."));
  }, [documentId, selectedId]);

  const previewReady = preview !== null && preview.id === selectedId;

  async function handleRestore() {
    if (!selectedId) return;
    setRestoring(true);
    setError(null);
    try {
      const doc = await api.restoreVersion(documentId, selectedId);
      onRestored(doc);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not restore this version.");
      setRestoring(false);
    }
  }

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="flex h-128 w-full max-w-3xl flex-col rounded-xl bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Version history</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            ✕
          </button>
        </div>

        {error && (
          <p className="mx-6 mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <div className="flex min-h-0 flex-1">
          <div className="w-56 shrink-0 overflow-y-auto border-r border-slate-200 py-2">
            {versions === null && (
              <p className="px-4 py-2 text-sm text-slate-400">Loading…</p>
            )}
            {versions?.length === 0 && (
              <p className="px-4 py-2 text-sm text-slate-400">
                No earlier checkpoints yet. Versions appear as you edit.
              </p>
            )}
            {versions?.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelectedId(v.id)}
                className={`block w-full px-4 py-2 text-left text-sm transition ${
                  selectedId === v.id ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <div className="font-medium">{formatTimestamp(v.created_at)}</div>
                <div className="text-xs text-slate-400">by {v.edited_by_name}</div>
              </button>
            ))}
          </div>

          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {previewReady ? (
                <div
                  className="prose prose-slate prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: preview!.content_html }}
                />
              ) : selectedId ? (
                <p className="text-sm text-slate-400">Loading…</p>
              ) : (
                <p className="text-sm text-slate-400">Select a version to preview it.</p>
              )}
            </div>
            {previewReady && (
              <div className="flex justify-end border-t border-slate-200 px-6 py-3">
                <button
                  onClick={handleRestore}
                  disabled={restoring}
                  className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {restoring ? "Restoring…" : "Restore this version"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
