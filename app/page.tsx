"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { DocumentListItem } from "@/lib/types";
import { useAuth } from "@/lib/useAuth";
import Header from "@/components/Header";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [documents, setDocuments] = useState<DocumentListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const loadDocuments = useCallback(() => {
    api
      .listDocuments()
      .then(setDocuments)
      .catch((err) => {
        if (!(err instanceof ApiError && err.status === 401)) {
          setError("Could not load documents.");
        }
      });
  }, []);

  useEffect(() => {
    if (user) loadDocuments();
  }, [user, loadDocuments]);

  async function handleCreate() {
    setBusy(true);
    setError(null);
    try {
      const doc = await api.createDocument("Untitled document");
      router.push(`/documents/${doc.id}`);
    } catch {
      setError("Could not create document.");
      setBusy(false);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setBusy(true);
    setError(null);
    try {
      const doc = await api.uploadDocument(file);
      router.push(`/documents/${doc.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed.");
      setBusy(false);
    }
  }

  if (authLoading || !user) {
    return (
      <main className="flex flex-1 items-center justify-center text-sm text-slate-400">
        Loading…
      </main>
    );
  }

  const owned = documents?.filter((d) => d.is_owner) ?? [];
  const shared = documents?.filter((d) => !d.is_owner) ?? [];

  return (
    <div className="flex min-h-full flex-1 flex-col bg-slate-50">
      <Header user={user} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold text-slate-900">Your documents</h1>
          <div className="flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md"
              className="hidden"
              onChange={handleUpload}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={busy}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Upload .txt / .md
            </button>
            <button
              onClick={handleCreate}
              disabled={busy}
              className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              New document
            </button>
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        <Section title="My documents" empty="You haven't created any documents yet." docs={owned} />
        <Section
          title="Shared with me"
          empty="No one has shared a document with you yet."
          docs={shared}
          showOwner
        />
      </main>
    </div>
  );
}

function Section({
  title,
  empty,
  docs,
  showOwner,
}: {
  title: string;
  empty: string;
  docs: DocumentListItem[];
  showOwner?: boolean;
}) {
  return (
    <section className="mt-8">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      {docs.length === 0 ? (
        <p className="mt-3 text-sm text-slate-400">{empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white">
          {docs.map((doc) => (
            <li key={doc.id}>
              <a
                href={`/documents/${doc.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-slate-50"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">{doc.title}</p>
                  <p className="text-xs text-slate-400">
                    Updated {formatDate(doc.updated_at)}
                    {showOwner && ` · shared by ${doc.owner_name}`}
                  </p>
                </div>
                {!showOwner && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                    Owner
                  </span>
                )}
                {showOwner && (
                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-600">
                    Shared
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
