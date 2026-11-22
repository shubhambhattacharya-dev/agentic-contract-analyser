"use client";

// ─── Shared primitives ────────────────────────────────────────────────────────

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 dark:border-slate-600 dark:border-t-blue-400 ${className}`}
    />
  );
}

export function StatusChip({ status }: { status: "ready" | "processing" | "error" }) {
  const styles = {
    ready:
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    processing:
      "bg-blue-500/10 text-blue-700 border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30",
    error:
      "bg-red-500/10 text-red-700 border-red-500/25 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30",
  } as const;

  const dotStyles = {
    ready: "bg-emerald-500",
    processing: "bg-blue-500 animate-pulse",
    error: "bg-red-500",
  } as const;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[status]}`} aria-hidden="true" />
      <span className="capitalize">{status}</span>
    </span>
  );
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-slate-300/80 bg-white/50 p-12 text-center shadow-sm backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/40">
      <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-slate-500 shadow-sm dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-300">
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</p>
      {hint ? <p className="max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">{hint}</p> : null}
      {action}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-2.5 rounded-2xl border border-red-200/80 bg-red-50/80 p-4 text-sm text-red-700 backdrop-blur-md dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300"
    >
      <span>{message}</span>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-red-300/80 bg-white/60 px-3 py-1 text-xs font-semibold hover:bg-red-100 dark:border-red-800 dark:bg-slate-900/60 dark:hover:bg-red-900/60"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function SeverityChip({
  severity,
}: {
  severity: "CRITICAL" | "MODERATE" | "MINOR";
}) {
  const styles = {
    CRITICAL:
      "bg-red-500/10 text-red-700 border-red-500/30 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30",
    MODERATE:
      "bg-amber-500/10 text-amber-800 border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
    MINOR:
      "bg-slate-500/10 text-slate-600 border-slate-400/30 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700",
  } as const;

  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${styles[severity]}`}
    >
      {severity}
    </span>
  );
}
