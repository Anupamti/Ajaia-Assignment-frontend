"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const POLL_INTERVAL_MS = 3000;
const SLOW_AFTER_MS = 15000;

export default function BackendGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const startedAt = Date.now();

    async function check() {
      try {
        const res = await fetch(`${API_URL}/api/health`, { cache: "no-store" });
        if (res.ok) {
          if (!cancelled) setReady(true);
          return;
        }
      } catch {
        // Backend unreachable (cold start, DNS not ready yet, etc.) - keep polling.
      }
      if (cancelled) return;
      if (Date.now() - startedAt > SLOW_AFTER_MS) setSlow(true);
      timer = setTimeout(check, POLL_INTERVAL_MS);
    }

    check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  if (ready) return <>{children}</>;

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" />
      <p className="text-sm font-medium text-slate-700">Waking up the server…</p>
      {slow && (
        <p className="max-w-xs text-xs text-slate-400">
          Free-tier backends spin down when idle and can take up to a minute
          to start back up. Hang tight — this page will continue on its own.
        </p>
      )}
    </main>
  );
}
