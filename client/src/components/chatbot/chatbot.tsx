"use client";

import { Bot, Leaf, MessageCircle, Send, Sparkles, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { z } from "zod";
import { authBaseUrl } from "@/lib/auth-client";

type ChatMessage = { role: "user" | "assistant"; content: string };

const accessTokenSchema = z.object({ token: z.string().min(1) });
const answerSchema = z.object({ answer: z.string().min(1) });

const suggestions = [
  "How do I request a pickup?",
  "কোন কোন বর্জ্য সংগ্রহ করা হয়?",
  "How can I check service availability?",
];

function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [isOpen, isSending, messages]);

  async function sendMessage(value = draft) {
    const content = value.trim();
    if (!content || isSending) return;

    const userMessage: ChatMessage = { role: "user", content };
    const conversation = [...messages, userMessage];
    while (conversation.length > 12) conversation.splice(0, 2);
    setMessages(conversation);
    setDraft("");
    setError(null);
    setIsSending(true);

    try {
      const tokenResponse = await fetch(`${authBaseUrl}/api/auth/token`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!tokenResponse.ok) {
        throw new Error("Please sign in to use the EcoCollect assistant.");
      }
      const tokenResult = accessTokenSchema.safeParse(await tokenResponse.json());
      if (!tokenResult.success) {
        throw new Error("Your session could not be verified. Please sign in again.");
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${tokenResult.data.token}`,
        },
        body: JSON.stringify({ messages: conversation }),
      });
      const payload = await response.json().catch(() => null) as unknown;
      if (!response.ok) {
        const message = z.object({ error: z.string() }).safeParse(payload);
        throw new Error(message.success ? message.data.error : "The assistant is unavailable right now.");
      }

      const answer = answerSchema.safeParse(payload);
      if (!answer.success) throw new Error("The assistant returned an invalid response. Please try again.");
      setMessages([...conversation, { role: "assistant", content: answer.data.answer }]);
    } catch (requestError) {
      setMessages(messages);
      setDraft(content);
      setError(requestError instanceof Error ? requestError.message : "The assistant is unavailable right now.");
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  function clearConversation() {
    if (isSending) return;
    setMessages([]);
    setDraft("");
    setError(null);
  }

  return (
    <div className="fixed bottom-4 right-4 z-[70] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {isOpen ? (
        <section
          aria-label="EcoCollect AI chat"
          className="flex h-[min(620px,calc(100dvh-6rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-emerald-100 bg-white shadow-2xl shadow-emerald-950/15"
        >
          <header className="flex items-center gap-3 bg-emerald-700 px-4 py-4 text-white">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/15">
              <Leaf aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold leading-tight">EcoCollect সহায়ক</h2>
              <p className="mt-0.5 text-xs text-emerald-50">Waste collection & recycling guide</p>
            </div>
            <button
              type="button"
              onClick={clearConversation}
              disabled={isSending}
              aria-label="Clear conversation"
              title="Clear conversation"
              className="grid size-9 place-items-center rounded-xl text-emerald-50 transition hover:bg-white/15 disabled:opacity-50"
            >
              <Trash2 aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              className="grid size-9 place-items-center rounded-xl text-emerald-50 transition hover:bg-white/15"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </header>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#f7fbf8] px-3 py-4 sm:px-4">
            <div className="mb-3 flex max-w-[88%] items-start gap-2.5 self-start">
              <span className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                <Bot aria-hidden="true" className="size-4" />
              </span>
              <p className="rounded-2xl rounded-tl-md bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-700 shadow-sm ring-1 ring-emerald-950/5">
                স্বাগতম! EcoCollect-এর বর্জ্য সংগ্রহ, ক্যাটাগরি ও রিসাইক্লিং সম্পর্কে কী জানতে চান?
                <span className="mt-1 block text-xs text-slate-500">Welcome! Ask me about EcoCollect collection and recycling.</span>
              </p>
            </div>

            {messages.map((message, index) => (
              <div
                key={`${index}-${message.role}`}
                className={`mb-3 flex max-w-[88%] items-start gap-2.5 ${message.role === "user" ? "self-end" : "self-start"}`}
              >
                {message.role === "assistant" ? (
                  <span className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                    <Bot aria-hidden="true" className="size-4" />
                  </span>
                ) : null}
                <p className={`whitespace-pre-wrap rounded-2xl px-3.5 py-3 text-sm leading-relaxed ${message.role === "user" ? "rounded-tr-md bg-emerald-700 text-white" : "rounded-tl-md bg-white text-slate-700 shadow-sm ring-1 ring-emerald-950/5"}`}>
                  {message.content}
                </p>
              </div>
            ))}

            {isSending ? (
              <div role="status" className="mb-3 flex items-center gap-2.5 self-start">
                <span className="grid size-7 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                  <Bot aria-hidden="true" className="size-4" />
                </span>
                <span className="flex items-center gap-1 rounded-2xl rounded-tl-md bg-white px-4 py-3 shadow-sm ring-1 ring-emerald-950/5">
                  <span className="size-1.5 animate-bounce rounded-full bg-emerald-700 [animation-delay:-0.2s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-emerald-700 [animation-delay:-0.1s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-emerald-700" />
                  <span className="sr-only">Assistant is replying</span>
                </span>
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
                {error}
              </p>
            ) : null}

            {messages.length === 0 && !isSending ? (
              <div className="mt-auto flex flex-wrap gap-2 pt-3">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void sendMessage(suggestion)}
                    className="rounded-full border border-emerald-200 bg-white px-3 py-2 text-left text-xs font-medium text-emerald-900 transition hover:border-emerald-400 hover:bg-emerald-50"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}
            <div ref={endOfMessagesRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-emerald-100 bg-white p-3">
            <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
              <label className="sr-only" htmlFor="ecocollect-chat-message">Your message</label>
              <textarea
                id="ecocollect-chat-message"
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value.slice(0, 1_200))}
                onKeyDown={handleKeyDown}
                placeholder="Ask about collection…"
                rows={1}
                maxLength={1_200}
                disabled={isSending}
                className="max-h-28 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!draft.trim() || isSending}
                aria-label="Send message"
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <Send aria-hidden="true" className="size-4" />
              </button>
            </div>
            <p className="mt-2 px-1 text-[11px] text-slate-500">Sign in required · AI guidance may need confirmation</p>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close EcoCollect assistant" : "Open EcoCollect assistant"}
        className="group flex h-14 items-center gap-2.5 rounded-full bg-emerald-700 px-4 text-white shadow-lg shadow-emerald-900/25 transition hover:-translate-y-0.5 hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300"
      >
        {isOpen ? <X aria-hidden="true" className="size-5" /> : <MessageCircle aria-hidden="true" className="size-5" />}
        <span className="text-sm font-semibold">{isOpen ? "Close" : "Ask EcoCollect"}</span>
        {!isOpen ? <Sparkles aria-hidden="true" className="size-4 text-emerald-200" /> : null}
      </button>
    </div>
  );
}

export { Chatbot };
