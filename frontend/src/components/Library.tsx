"use client";

// ─── Document library: list, open, delete ─────────────────────────────────────

import type { DocumentMeta } from "@/lib/api";
import { formatBytes, formatDate } from "@/lib/format";
import { EmptyState, ErrorState, Spinner, StatusChip } from "@/components/common";

export function Library(props: {
  documents: DocumentMeta[];
  loading: boolean;
  error: string | null;
  selectedIds: string[];
  activeDocId: string | null;
  onToggleSelect: (documentId: string) => void;
  onOpen: (documentId: string) => void;
  onDelete: (documentId: string) => void;
  deletingDocId: string | null;
  onRetry: () => void;
  onGoUpload: () => void;
}) {
  if (props.loading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        {[1, 2, 3].map((index) => (
          <div
            key={index}
            className="h-20 animate-pulse rounded-2xl border border-slate-200/60 bg-white/60 backdrop-blur-md dark:border-slate-800/60 dark:bg-slate-900/50"
          />
        ))}
        <span className="sr-only">Loading documents</span>
      </div>
    );
  }

  if (props.error) {
    return <ErrorState message={props.error} onRetry={props.onRetry} />;
  }

  if (props.documents.length === 0) {
    return (
      <EmptyState
        title="No documents yet"
        hint="Upload a PDF or DOCX contract to start asking questions about it."
        action={
          <button
            type="button"
            onClick={props.onGoUpload}
            className="mt-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700"
          >
            + Upload your first document
          </button>
        }
      />
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {props.documents.map((document) => {
        const selected = props.selectedIds.includes(document.documentId);
        const active = props.activeDocId === document.documentId;

        return (
          <li
            key={document.documentId}
            className={`group rounded-2xl border bg-white/75 p-4 shadow-sm backdrop-blur-xl transition-all hover:shadow-md dark:bg-slate-900/70 ${
              active
                ? "border-blue-500/60 ring-1 ring-blue-500/20 dark:border-blue-500/60"
                : "border-slate-200/80 hover:border-slate-300 dark:border-slate-800/80 dark:hover:border-slate-700"
            }`}
          >
            <div className="flex flex-wrap items-center gap-3.5">
              <input
                type="checkbox"
                checked={selected}
                onChange={() => props.onToggleSelect(document.documentId)}
                aria-label={`Select ${document.originalName} for chat`}
                className="h-4 w-4 rounded accent-blue-600"
              />

              <button
                type="button"
                onClick={() => props.onOpen(document.documentId)}
                className="min-w-0 flex-1 text-left"
              >
                <span className="block truncate text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                  {document.originalName}
                </span>
                <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                  {document.pageCount} pages · {formatBytes(document.sizeBytes)} ·{" "}
                  {formatDate(document.createdAt)} · {document.childChunkCount} chunks
                </span>
              </button>

              <StatusChip
                status={
                  document.status === "ready" || !document.status
                    ? "ready"
                    : "processing"
                }
              />

              <button
                type="button"
                onClick={() => props.onOpen(document.documentId)}
                className="rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-700 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-300"
              >
                Open
              </button>

              <button
                type="button"
                onClick={() => props.onDelete(document.documentId)}
                disabled={props.deletingDocId === document.documentId}
                className="rounded-xl border border-red-200/80 bg-red-50/40 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100/70 disabled:opacity-50 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-950/70"
              >
                {props.deletingDocId === document.documentId ? (
                  <Spinner className="border-red-300 border-t-red-600" />
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
