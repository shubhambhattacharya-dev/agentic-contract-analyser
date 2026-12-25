"use client";

// ─── Sidebar: frosted glassmorphism + smooth slide-in/out collapsible drawer ─

import { useRef } from "react";

import type { ConversationSummary } from "@/lib/api";
import { formatRelative } from "@/lib/format";
import { Spinner } from "@/components/common";
import type { Theme } from "@/hooks/useTheme";

export type View = "documents" | "chat" | "compare";

export function Sidebar(props: {
  view: View;
  onView: (view: View) => void;
  conversations: ConversationSummary[];
  onOpenConversation: (conversationId: string) => void;
  onUploadFile: (file: File) => void;
  uploading: boolean;
  uploadPercent: number;
  uploadError: string | null;
  theme: Theme;
  onToggleTheme: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isCollapsed = props.collapsed ?? false;

  const navIcon = (target: View) => {
    if (target === "documents") {
      return (
        <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
      );
    }
    if (target === "chat") {
      return (
        <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      );
    }
    return (
      <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
      </svg>
    );
  };

  const navItem = (label: string, target: View) => {
    const active = props.view === target;
    return (
      <button
        key={target}
        type="button"
        onClick={() => props.onView(target)}
        aria-current={active ? "page" : undefined}
        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-all ${
          active
            ? "bg-blue-600/10 text-blue-700 shadow-sm ring-1 ring-blue-500/20 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-400/25"
            : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white"
        }`}
      >
        {navIcon(target)}
        <span className="truncate">{label}</span>
      </button>
    );
  };

  return (
    <aside
      aria-label="Workspace navigation"
      aria-hidden={isCollapsed}
      className={`relative z-20 flex h-full shrink-0 flex-col border-slate-200/80 bg-white/75 backdrop-blur-xl transition-all duration-300 ease-in-out dark:border-slate-800/80 dark:bg-slate-900/75 ${
        isCollapsed
          ? "w-0 -translate-x-full overflow-hidden border-r-0 p-0 opacity-0 pointer-events-none"
          : "w-64 translate-x-0 gap-4 border-r p-4 opacity-100"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-bold text-white shadow-sm shadow-blue-500/20">
            CL
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">
              ContractLens
            </p>
            <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Verified Contract AI
            </p>
          </div>
        </div>

        {props.onToggleCollapse ? (
          <button
            type="button"
            onClick={props.onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 bg-white/60 text-slate-500 hover:border-slate-300 hover:bg-slate-100/80 hover:text-slate-800 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
          </button>
        ) : null}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx"
        className="hidden"
        aria-label="Upload a contract (PDF or DOCX)"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) props.onUploadFile(file);
          event.target.value = "";
        }}
      />

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={props.uploading}
        className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all hover:from-blue-700 hover:to-indigo-700 hover:shadow-md disabled:opacity-60"
      >
        {props.uploading ? (
          <Spinner className="border-white/40 border-t-white" />
        ) : (
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
        )}
        <span className="truncate">
          {props.uploading
            ? props.uploadPercent >= 100
              ? "Processing…"
              : `Uploading ${props.uploadPercent}%`
            : "Upload Document"}
        </span>
      </button>

      {props.uploadError ? (
        <p role="alert" className="rounded-lg border border-red-200/80 bg-red-50/80 px-2.5 py-1.5 text-xs text-red-600 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-400">
          {props.uploadError}
        </p>
      ) : null}

      <nav className="flex flex-col gap-1" aria-label="Main">
        {navItem("Documents", "documents")}
        {navItem("Chat", "chat")}
        {navItem("Compare", "compare")}
      </nav>

      <div className="flex-1 overflow-y-auto border-t border-slate-200/60 pt-3 dark:border-slate-800/60">
        <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Recent conversations
        </p>

        {props.conversations.length === 0 ? (
          <p className="px-2 text-xs text-slate-400 dark:text-slate-500">No conversations yet</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {props.conversations.map((conversation) => (
              <li key={conversation.conversationId}>
                <button
                  type="button"
                  onClick={() => props.onOpenConversation(conversation.conversationId)}
                  className="w-full rounded-xl px-2.5 py-2 text-left text-sm text-slate-600 transition-colors hover:bg-slate-200/50 dark:text-slate-300 dark:hover:bg-slate-800/60"
                >
                  <span className="block truncate font-medium">
                    {conversation.messages.find((message) => message.role === "user")
                      ?.content ?? "Conversation"}
                  </span>
                  <span className="block text-[11px] text-slate-400 dark:text-slate-500">
                    {formatRelative(conversation.updatedAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={props.onToggleTheme}
        className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white/60 px-3 py-2 text-left text-xs font-medium text-slate-600 backdrop-blur-sm hover:bg-slate-100/80 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800"
        aria-label={`Switch to ${props.theme === "dark" ? "light" : "dark"} mode`}
      >
        <span>{props.theme === "dark" ? "☀ Light mode" : "☾ Dark mode"}</span>
        <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-slate-700/70 dark:text-slate-400">
          Theme
        </span>
      </button>
    </aside>
  );
}
