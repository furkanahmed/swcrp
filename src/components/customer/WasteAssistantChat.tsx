"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import type { AiChatResponse, ChatMessage } from "@/types/ai";

// Keep in sync with backend/src/utils/aiChat.ts.
const AI_MAX_MESSAGES = 20;
const AI_MESSAGE_MAX_LENGTH = 2000;

// Only the latest messages are sent, and the list must start with the customer
// because the backend validates the conversation shape.
function buildApiMessages(messages: ChatMessage[]) {
  const recent = messages
    .slice(-AI_MAX_MESSAGES)
    .map(({ role, content }) => ({ role, content }));

  while (recent.length > 0 && recent[0].role !== "user") {
    recent.shift();
  }
  return recent;
}

// Floating Gemini-powered assistant shown only inside the Customer dashboard
// layout. It talks to our Express backend; the Gemini API key never reaches the
// browser.
export default function WasteAssistantChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [inputError, setInputError] = useState("");

  const panelId = useId();
  const headingId = useId();
  const inputId = useId();
  const inputErrorId = useId();

  const toggleRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(0);

  function createMessageId() {
    nextIdRef.current += 1;
    return `ai-message-${nextIdRef.current}`;
  }

  function closeChat() {
    setOpen(false);
    toggleRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [open, messages, loading, error]);

  async function requestReply(conversation: ChatMessage[]) {
    const apiMessages = buildApiMessages(conversation);
    if (apiMessages.length === 0) return;

    setLoading(true);
    setError("");

    try {
      const response = await apiFetch("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({ messages: apiMessages }),
      });
      const result = (await response.json().catch(() => null)) as AiChatResponse | null;

      if (
        !response.ok ||
        !result?.success ||
        typeof result.reply !== "string" ||
        !result.reply.trim()
      ) {
        throw new Error(result?.message ?? "Could not get a reply. Please try again.");
      }

      const reply = result.reply.trim();
      setMessages((current) => [
        ...current,
        { id: createMessageId(), role: "assistant", content: reply },
      ]);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not get a reply. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const content = input.trim();
    if (!content) {
      setInputError("Please enter a message.");
      return;
    }

    const nextMessages: ChatMessage[] = [
      ...messages,
      { id: createMessageId(), role: "user", content },
    ];
    setMessages(nextMessages);
    setInput("");
    setInputError("");
    void requestReply(nextMessages);
  }

  function retry() {
    if (loading || messages.length === 0) return;
    void requestReply(messages);
  }

  return (
    <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section
          id={panelId}
          role="dialog"
          aria-labelledby={headingId}
          className="flex max-h-[calc(100vh-7rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-xl border border-base-300 bg-base-100 shadow-xl"
        >
          <div className="flex shrink-0 items-start justify-between gap-2 border-b border-base-300 px-4 py-3">
            <div>
              <h2 id={headingId} className="text-base font-semibold">
                Waste Management Assistant
              </h2>
              <p className="mt-0.5 text-xs text-base-content/70">
                General recycling and waste guidance
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-circle btn-sm"
              aria-label="Close Waste Management Assistant"
              onClick={closeChat}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div
            ref={logRef}
            role="log"
            aria-live="polite"
            aria-label="Waste assistant conversation"
            className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
          >
            {messages.length === 0 && !loading && (
              <div className="rounded-lg border border-base-300 bg-base-200/60 p-3 text-sm text-base-content/80">
                <p className="font-medium text-base-content">Hi! How can I help?</p>
                <p className="mt-1">
                  Ask about waste categories, how to recycle something, waste reduction tips,
                  or how the collection process works. I cannot see your requests, payments,
                  or account records.
                </p>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                    message.role === "user"
                      ? "bg-primary text-primary-content"
                      : "bg-base-200 text-base-content"
                  }`}
                >
                  <span className="sr-only">
                    {message.role === "user" ? "You: " : "Assistant: "}
                  </span>
                  <p className="whitespace-pre-wrap break-words">{message.content}</p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start" role="status">
                <div className="flex items-center gap-2 rounded-xl bg-base-200 px-3 py-2 text-sm text-base-content/80">
                  <span className="loading loading-dots loading-sm" aria-hidden="true" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            {error && (
              <div role="alert" className="alert alert-error alert-soft text-sm">
                <span className="flex-1">{error}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  disabled={loading}
                  onClick={retry}
                >
                  Try again
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="shrink-0 border-t border-base-300 p-3">
            <label htmlFor={inputId} className="sr-only">
              Your message
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                id={inputId}
                type="text"
                className={`input min-w-0 flex-1 ${inputError ? "input-error" : ""}`}
                placeholder="Ask about waste or recycling..."
                value={input}
                maxLength={AI_MESSAGE_MAX_LENGTH}
                onChange={(event) => {
                  setInput(event.target.value);
                  if (inputError) setInputError("");
                }}
                disabled={loading}
                aria-invalid={Boolean(inputError)}
                aria-describedby={inputError ? inputErrorId : undefined}
                autoComplete="off"
              />
              <button
                type="submit"
                className="btn btn-primary shrink-0"
                disabled={loading || !input.trim()}
              >
                {loading ? (
                  <>
                    <span className="loading loading-spinner loading-xs" aria-hidden="true" />
                    Sending
                  </>
                ) : (
                  "Send"
                )}
              </button>
            </div>
            {inputError && (
              <p id={inputErrorId} role="alert" className="mt-1.5 text-xs text-error">
                {inputError}
              </p>
            )}
            <p className="mt-2 text-[11px] text-base-content/60">
              For general waste and recycling guidance only. Check your dashboard for request
              or payment details.
            </p>
          </form>
        </section>
      )}

      <button
        ref={toggleRef}
        type="button"
        className="btn btn-primary gap-2 rounded-full px-3 shadow-lg sm:px-4"
        aria-label={open ? "Close Waste Assistant" : "Open Waste Assistant"}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 10.5h8M8 14h5m-6.5 5.5v-2.25A8.25 8.25 0 1 1 16.5 19l-3 1.5-2-1.5H6.5Z"
          />
        </svg>
        <span className="hidden sm:inline">Waste Assistant</span>
      </button>
    </div>
  );
}
