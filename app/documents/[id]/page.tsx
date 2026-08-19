"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import type { DocumentDetail } from "@/lib/types";
import { useAuth } from "@/lib/useAuth";
import Header from "@/components/Header";
import DocEditor from "@/components/Editor";
import ShareDialog from "@/components/ShareDialog";
import VersionHistory from "@/components/VersionHistory";

type SaveState = "idle" | "saving" | "saved" | "error";

export default function DocumentPage() {
  const { id: documentId } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [doc, setDoc] = useState<DocumentDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [title, setTitle] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [shareOpen, setShareOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!user || !documentId) return;
    api
      .getDocument(documentId)
      .then((d) => {
        setDoc(d);
        setTitle(d.title);
      })
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
          setNotFound(true);
        }
      });
  }, [user, documentId]);

  const persist = useCallback(
    (payload: { title?: string; content_html?: string }) => {
      if (saveTimeout.current) clearTimeout(saveTimeout.current);
      saveTimeout.current = setTimeout(async () => {
        setSaveState("saving");
        try {
          const updated = await api.updateDocument(documentId, payload);
          setDoc(updated);
          setSaveState("saved");
        } catch {
          setSaveState("error");
        }
      }, 600);
    },
    [documentId]
  );

  function handleTitleChange(next: string) {
    setTitle(next);
    persist({ title: next });
  }

  function handleContentChange(html: string) {
    persist({ content_html: html });
  }

  function handleRestored(restored: DocumentDetail) {
    setDoc(restored);
    setTitle(restored.title);
  }

  if (authLoading || (!doc && !notFound)) {
    return (
      <main className="flex flex-1 items-center justify-center text-sm text-slate-400">
        Loading…
      </main>
    );
  }

  if (notFound || !doc) {
    return (
      <div className="flex min-h-full flex-1 flex-col">
        <Header user={user} />
        <main className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-lg font-medium text-slate-800">Document not found</p>
          <p className="text-sm text-slate-500">
            It may not exist, or it hasn&apos;t been shared with you.
          </p>
          <Link href="/" className="text-sm text-indigo-600 hover:underline">
            Back to your documents
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-slate-50">
      <Header user={user} />
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/")}
            className="text-sm text-slate-400 hover:text-slate-700"
          >
            ← Back
          </button>
          <input
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            className="rounded-md border border-transparent px-2 py-1 text-lg font-medium text-slate-900 hover:border-slate-200 focus:border-slate-300 focus:outline-none"
          />
          <span
            className={`rounded-full px-2 py-0.5 text-xs ${
              doc.is_owner ? "bg-slate-100 text-slate-500" : "bg-indigo-50 text-indigo-600"
            }`}
          >
            {doc.is_owner ? "Owner" : `Shared by ${doc.owner_name}`}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <SaveIndicator state={saveState} />
          <button
            onClick={() => setHistoryOpen(true)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            History
          </button>
          {doc.is_owner && (
            <button
              onClick={() => setShareOpen(true)}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Share{doc.shared_with.length > 0 ? ` (${doc.shared_with.length})` : ""}
            </button>
          )}
        </div>
      </div>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-6">
        <DocEditor content={doc.content_html} onChange={handleContentChange} />
      </main>

      {shareOpen && user && (
        <ShareDialog
          documentId={doc.id}
          currentUserId={user.id}
          sharedWith={doc.shared_with}
          onClose={() => setShareOpen(false)}
          onShared={(sharedWith) => setDoc((prev) => (prev ? { ...prev, shared_with: sharedWith } : prev))}
        />
      )}

      {historyOpen && (
        <VersionHistory
          documentId={doc.id}
          onClose={() => setHistoryOpen(false)}
          onRestored={handleRestored}
        />
      )}
    </div>
  );
}

function SaveIndicator({ state }: { state: SaveState }) {
  const label =
    state === "saving"
      ? "Saving…"
      : state === "saved"
        ? "Saved"
        : state === "error"
          ? "Couldn't save"
          : "";
  if (!label) return null;
  return (
    <span className={`text-xs ${state === "error" ? "text-red-600" : "text-slate-400"}`}>
      {label}
    </span>
  );
}
