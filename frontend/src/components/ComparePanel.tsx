"use client";

// ─── Comparison: real POST /api/compare, backend severity/kinds only ─────────

import { useState } from "react";

import {
  api,
  ApiError,
  type ComparisonResponse,
  type DocumentMeta,
} from "@/lib/api";
import { EmptyState, ErrorState, SeverityChip, Spinner } from "@/components/common";

type Filter = "all" | "changed" | "added" | "removed";

export function ComparePanel(props: {
  documents: DocumentMeta[];
  onOpenEvidence: (documentId: string, startOffset: number | null) => void;
}) {
  const [docA, setDocA] = useState<string>("");
  const [docB, setDocB] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ComparisonResponse | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const runCompare = async () => {
    if (!docA || !docB || docA === docB) {
      setError("Pick two different documents to compare.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      setResult(await api.compare(docA, docB));
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : "The comparison failed unexpectedly.",
      );
    } finally {
      setLoading(false);
    }
  };

  const selector = (
    value: string,
    onChange: (value: string) => void,
    label: string,
  ) => (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={label}
      className="min-w-0 flex-1 rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-2 text-sm shadow-sm backdrop-blur-md dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-white"
    >
      <option value="">Select a document…</option>
      {props.documents.map((document) => (
        <option key={document.documentId} value={document.documentId}>
          {document.originalName}
        </option>
      ))}
    </select>
  );

  const visibleChanges = result
    ? result.changes.filter((change) => filter === "all" || change.kind === filter)
    : [];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto p-6">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-5 flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-white/75 p-4 shadow-sm backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-900/75">
          {selector(docA, setDocA, "Document A")}
          <span aria-hidden="true" className="px-1 text-slate-400">⇄</span>
          {selector(docB, setDocB, "Document B")}
          <button
            type="button"
            onClick={runCompare}
            disabled={loading || !docA || !docB}
            className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
          >
            {loading ? <Spinner className="border-white/40 border-t-white" /> : "Compare"}
          </button>
        </div>

        {error ? <ErrorState message={error} /> : null}

        {!result && !loading && !error ? (
          <EmptyState
            title="Compare two versions of a contract"
            hint="Pick the original and the amendment — differences are reported at clause level with severity."
          />
        ) : null}

        {result ? (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
              {(
                [
                  ["all", `All (${result.changes.length})`],
                  ["changed", `Changed (${result.counts.moderate + result.counts.critical})`],
                  ["added", `Added`],
                  ["removed", `Missing`],
                ] as [Filter, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  aria-pressed={filter === value}
                  className={`rounded-full border px-3.5 py-1 font-semibold backdrop-blur-sm transition-all ${
                    filter === value
                      ? "border-blue-500/40 bg-blue-600/10 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
                      : "border-slate-200/80 bg-white/60 text-slate-600 hover:bg-white dark:border-slate-700/80 dark:bg-slate-900/60 dark:text-slate-300"
                  }`}
                >
                  {label}
                </button>
              ))}
              <span className="ml-auto font-medium text-slate-500 dark:text-slate-400">
                🔥 {result.counts.critical} critical · {result.counts.moderate} moderate ·{" "}
                {result.counts.minor} minor
              </span>
            </div>

            {visibleChanges.length === 0 ? (
              <EmptyState
                title="No differences in this category"
                hint="The selected documents are equivalent here."
              />
            ) : (
              <ul className="flex flex-col gap-3">
                {visibleChanges.map((change, index) => (
                  <li
                    key={index}
                    className="rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-900/80"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {change.label}
                      </span>
                      <span className="rounded-full border border-slate-200/80 bg-slate-100/70 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {change.kind}
                      </span>
                      <SeverityChip severity={change.severity} />
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {change.summary}
                    </p>

                    {change.textA || change.textB ? (
                      <details className="mt-2.5">
                        <summary className="cursor-pointer text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">
                          View clause evidence
                        </summary>
                        <div className="mt-2.5 grid gap-3 md:grid-cols-2">
                          {change.textA ? (
                            <blockquote className="whitespace-pre-wrap rounded-xl border border-slate-200/70 bg-slate-50/80 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                              <span className="mb-1 block font-semibold text-slate-800 dark:text-slate-100">Version A</span>
                              {change.textA.slice(0, 800)}
                            </blockquote>
                          ) : null}
                          {change.textB ? (
                            <blockquote className="whitespace-pre-wrap rounded-xl border border-slate-200/70 bg-slate-50/80 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                              <span className="mb-1 block font-semibold text-slate-800 dark:text-slate-100">Version B</span>
                              {change.textB.slice(0, 800)}
                            </blockquote>
                          ) : null}
                        </div>
                      </details>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
