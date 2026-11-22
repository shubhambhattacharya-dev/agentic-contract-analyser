"use client";

// ─── Root workspace: library ↔ chat ↔ compare with the evidence viewer ───────

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  api,
  ApiError,
  uploadDocument as uploadDocumentApi,
  waitForDocument,
  type CitedSource,
  type ConversationSummary,
  type DocumentMeta,
} from "@/lib/api";
import { validateUploadFile } from "@/lib/format";
import { useChat } from "@/hooks/useChat";
import { useTheme } from "@/hooks/useTheme";
import { Sidebar, type View } from "@/components/Sidebar";
import { Library } from "@/components/Library";
import { ChatPanel } from "@/components/ChatPanel";
import { ViewerPanel, type ViewerFocus } from "@/components/ViewerPanel";
import { MetadataTab, SectionsTab } from "@/components/WorkspaceTabs";
import { ComparePanel } from "@/components/ComparePanel";
import { StatusChip } from "@/components/common";

const MAX_SELECTED = 5;

type WorkspaceTab = "chat" | "sections" | "metadata";

export default function Page() {
  const { theme, toggle } = useTheme();

  const [documents, setDocuments] = useState<DocumentMeta[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [libraryError, setLibraryError] = useState<string | null>(null);

  const [view, setView] = useState<View>("documents");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [tab, setTab] = useState<WorkspaceTab>("chat");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [viewerFocus, setViewerFocus] = useState<ViewerFocus | null>(null);

  const chat = useChat();

  const refreshLibrary = useCallback(async () => {
    setLibraryLoading(true);
    setLibraryError(null);

    try {
      const { documents: result } = await api.listDocuments();
      setDocuments(result);
    } catch (cause) {
      setLibraryError(
        cause instanceof ApiError ? cause.message : "Failed to load the library.",
      );
    } finally {
      setLibraryLoading(false);
    }
  }, []);

  const refreshConversations = useCallback(async () => {
    try {
      const { conversations: result } = await api.listConversations();
      setConversations(result);
    } catch {
      // Sidebar history is non-critical — leave it empty on failure.
    }
  }, []);

  useEffect(() => {
    void refreshLibrary();
    void refreshConversations();
  }, [refreshLibrary, refreshConversations]);

  const activeDocument = useMemo(
    () => documents.find((document) => document.documentId === activeDocId) ?? null,
    [documents, activeDocId],
  );

  const documentNames = useMemo(
    () =>
      Object.fromEntries(
        documents.map((document) => [document.documentId, document.originalName]),
      ),
    [documents],
  );

  const handleUploadFile = useCallback(
    async (file: File) => {
      const validation = validateUploadFile(file);

      if (validation) {
        setUploadError(validation);
        return;
      }

      setUploading(true);
      setUploadError(null);
      setUploadPercent(0);

      try {
        const { document } = await uploadDocumentApi(file, setUploadPercent);

        await waitForDocument(document.documentId);

        await refreshLibrary();
        setSelectedIds((previous) =>
          previous.length >= MAX_SELECTED
            ? previous
            : [...previous, document.documentId],
        );
        setActiveDocId(document.documentId);
        setView("chat");
        chat.reset();
      } catch (cause) {
        setUploadError(
          cause instanceof ApiError ? cause.message : "Upload failed.",
        );
        await refreshLibrary();
      } finally {
        setUploading(false);
      }
    },
    [refreshLibrary, chat],
  );

  const handleDelete = useCallback(
    async (documentId: string) => {
      if (!window.confirm("Delete this document and its chat history?")) {
        return;
      }

      setDeletingDocId(documentId);

      try {
        await api.deleteDocument(documentId);
        setSelectedIds((previous) =>
          previous.filter((id) => id !== documentId),
        );
        if (activeDocId === documentId) {
          setActiveDocId(null);
        }
        await refreshLibrary();
        await refreshConversations();
      } catch (cause) {
        setLibraryError(
          cause instanceof ApiError ? cause.message : "Delete failed.",
        );
      } finally {
        setDeletingDocId(null);
      }
    },
    [activeDocId, refreshLibrary, refreshConversations],
  );

  const handleToggleSelect = useCallback((documentId: string) => {
    setSelectedIds((previous) => {
      if (previous.includes(documentId)) {
        return previous.filter((id) => id !== documentId);
      }

      if (previous.length >= MAX_SELECTED) {
        return previous;
      }

      return [...previous, documentId];
    });
  }, []);

  const handleOpen = useCallback(
    (documentId: string) => {
      setActiveDocId(documentId);
      setSelectedIds((previous) =>
        previous.includes(documentId) ? previous : [documentId],
      );
      setViewerFocus(null);
      chat.reset();
      setView("chat");
      setTab("chat");
    },
    [chat],
  );

  const handleOpenConversation = useCallback(
    async (conversationId: string) => {
      try {
        const { conversation } = await api.getConversation(conversationId);

        chat.reset();
        chat.setMessages(conversation.messages);
        setSelectedIds(
          conversation.documentIds.filter((id) =>
            documents.some((document) => document.documentId === id),
          ),
        );
        if (conversation.documentIds[0]) {
          setActiveDocId(conversation.documentIds[0]);
        }
        setView("chat");
        setTab("chat");
      } catch (cause) {
        setLibraryError(
          cause instanceof ApiError
            ? cause.message
            : "Could not open the conversation.",
        );
      }
    },
    [chat, documents],
  );

  const handleOpenCitation = useCallback((source: CitedSource) => {
    setActiveDocId(source.documentId);
    setViewerFocus({
      documentId: source.documentId,
      startOffset: source.startOffset,
      endOffset: source.endOffset,
      nonce: Date.now(),
    });
  }, []);

  const handleGoToSection = useCallback(
    (startOffset: number) => {
      if (!activeDocId) return;
      setViewerFocus({
        documentId: activeDocId,
        startOffset,
        endOffset: startOffset + 400,
        nonce: Date.now(),
      });
    },
    [activeDocId],
  );

  const startChat = useCallback(
    (question: string) => {
      if (selectedIds.length === 0) {
        return;
      }
      chat.send(question, selectedIds, chat.conversationId ?? undefined);
      setView("chat");
    },
    [chat, selectedIds],
  );

  const expandSidebarButton = sidebarCollapsed ? (
    <button
      type="button"
      onClick={() => setSidebarCollapsed(false)}
      aria-label="Open sidebar"
      title="Open sidebar"
      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-md hover:border-blue-400 hover:text-blue-600 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:text-blue-300"
    >
      <svg className="h-4 w-4 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
      </svg>
      <span>Menu</span>
    </button>
  ) : null;

  return (
    <div className="relative flex h-screen overflow-hidden bg-gradient-to-br from-slate-50 via-slate-100/70 to-blue-50/40 text-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 dark:text-slate-100">
      {/* Subtle ambient background glow for frosted glass depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/3 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl dark:bg-blue-500/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl dark:bg-indigo-500/10"
      />

      <Sidebar
        view={view}
        onView={(next) => {
          setView(next);
          if (next === "chat" && !activeDocument && selectedIds[0]) {
            setActiveDocId(selectedIds[0]);
          }
        }}
        conversations={conversations}
        onOpenConversation={handleOpenConversation}
        onUploadFile={handleUploadFile}
        uploading={uploading}
        uploadPercent={uploadPercent}
        uploadError={uploadError}
        theme={theme}
        onToggleTheme={toggle}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <main className="relative z-10 flex min-w-0 flex-1 flex-col">
        {view === "documents" ? (
          <section className="min-h-0 flex-1 overflow-y-auto p-6 md:p-8">
            <div className="mx-auto max-w-5xl">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/70 px-5 py-4 shadow-sm backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-900/70">
                <div className="flex items-center gap-3">
                  {expandSidebarButton}
                  <div>
                    <h1 className="text-xl font-bold tracking-tight">Documents</h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Select up to {MAX_SELECTED} documents to chat across with deterministic quote verification.
                    </p>
                  </div>
                </div>

                {selectedIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeDocId) setActiveDocId(selectedIds[0]!);
                      setView("chat");
                    }}
                    className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 hover:from-blue-700 hover:to-indigo-700"
                  >
                    Chat with {selectedIds.length} selected document
                    {selectedIds.length > 1 ? "s" : ""} →
                  </button>
                ) : null}
              </div>

              <Library
                documents={documents}
                loading={libraryLoading}
                error={libraryError}
                selectedIds={selectedIds}
                activeDocId={activeDocId}
                onToggleSelect={handleToggleSelect}
                onOpen={handleOpen}
                onDelete={handleDelete}
                deletingDocId={deletingDocId}
                onRetry={refreshLibrary}
                onGoUpload={() =>
                  document
                    .querySelector<HTMLInputElement>(
                      'input[aria-label^="Upload a contract"]',
                    )
                    ?.click()
                }
              />
            </div>
          </section>
        ) : view === "compare" ? (
          <section className="flex min-h-0 flex-1 flex-col">
            {sidebarCollapsed ? (
              <div className="border-b border-slate-200/80 bg-white/70 px-4 py-2.5 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-900/70">
                {expandSidebarButton}
              </div>
            ) : null}
            <div className="min-h-0 flex-1">
              <ComparePanel
                documents={documents}
                onOpenEvidence={(documentId, startOffset) => {
                  setActiveDocId(documentId);
                  setViewerFocus({
                    documentId,
                    startOffset,
                    endOffset: startOffset !== null ? startOffset + 400 : null,
                    nonce: Date.now(),
                  });
                  setView("chat");
                }}
              />
            </div>
          </section>
        ) : (
          <section className="flex min-h-0 flex-1 flex-col">
            {activeDocument ? (
              <>
                <header className="border-b border-slate-200/80 bg-white/75 px-5 py-3.5 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-900/75">
                  <div className="flex flex-wrap items-center gap-3">
                    {expandSidebarButton}
                    <h1 className="min-w-0 flex-1 truncate text-lg font-bold tracking-tight">
                      {activeDocument.originalName}
                    </h1>
                    <StatusChip status="ready" />
                    <span className="rounded-lg border border-slate-200/70 bg-slate-100/70 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300">
                      {activeDocument.pageCount} pages ·{" "}
                      {Math.round(activeDocument.sizeBytes / 1024)} KB
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Selected ({selectedIds.length}):
                      </span>
                      {selectedIds.map((id) => (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-2.5 py-0.5 text-xs font-medium shadow-sm backdrop-blur-sm dark:border-slate-700/80 dark:bg-slate-800/80"
                        >
                          <span className="max-w-[140px] truncate">
                            {documentNames[id] ?? id}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleSelect(id)}
                            aria-label={`Remove ${documentNames[id] ?? id} from selection`}
                            className="text-slate-400 hover:text-red-500"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      {selectedIds.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => setView("documents")}
                          className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                        >
                          + Add document
                        </button>
                      ) : null}
                    </div>

                    <div
                      className="flex gap-1 rounded-xl border border-slate-200/70 bg-slate-100/70 p-1 dark:border-slate-800 dark:bg-slate-800/60"
                      role="tablist"
                      aria-label="Workspace views"
                    >
                      {(["chat", "sections", "metadata"] as WorkspaceTab[]).map(
                        (candidate) => (
                          <button
                            key={candidate}
                            type="button"
                            role="tab"
                            aria-selected={tab === candidate}
                            onClick={() => setTab(candidate)}
                            className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition-all ${
                              tab === candidate
                                ? "bg-white text-blue-700 shadow-sm dark:bg-slate-900 dark:text-blue-300"
                                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                            }`}
                          >
                            {candidate}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                </header>

                <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                  <div className="min-h-0 flex-1">
                    {tab === "chat" ? (
                      <ChatPanel
                        messages={chat.messages}
                        live={chat.live}
                        error={chat.error}
                        busy={chat.busy}
                        documentNames={documentNames}
                        onSend={startChat}
                        onStop={chat.stop}
                        onOpenCitation={handleOpenCitation}
                      />
                    ) : tab === "sections" ? (
                      <div className="h-full overflow-y-auto">
                        <SectionsTab
                          document={activeDocument}
                          onGoToSection={handleGoToSection}
                        />
                      </div>
                    ) : (
                      <div className="h-full overflow-y-auto">
                        <MetadataTab document={activeDocument} />
                      </div>
                    )}
                  </div>

                  <div className="min-h-0 lg:w-[44%]">
                    <ViewerPanel document={activeDocument} focus={viewerFocus} />
                  </div>
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col">
                {sidebarCollapsed ? (
                  <div className="border-b border-slate-200/80 bg-white/70 px-4 py-2.5 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-900/70">
                    {expandSidebarButton}
                  </div>
                ) : null}
                <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  Open a document from the library to start chatting with it.
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
