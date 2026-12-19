"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const welcome: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi — I’m Trust AI. Bring me a question, plan, draft, decision, or anything you want to make clearer.",
};

function SendIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d="m5 12 14-7-4.8 14-2.5-5.2L5 12Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="m11.7 13.8 3.2-3.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([welcome]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error ?? "No reply");
      }

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.reply as string,
        },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "Something interrupted that request. Your message is still here, so you can try sending it again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">TRUST 1.0</p>
          <h1>Trust AI</h1>
        </div>
        <div className="status">
          <span aria-hidden="true" />
          Local conversation
        </div>
      </header>

      <section className="workspace">
        <aside className="context-panel">
          <div>
            <p className="eyebrow">YOUR SPACE</p>
            <h2>Clear thinking,<br />one step at a time.</h2>
            <p className="context-copy">
              An all-rounder for questions, writing, study, planning, decisions,
              and everyday progress.
            </p>
          </div>

          <div className="architecture-note">
            <p className="note-title">How Trust 1.0 works</p>
            <p>
              Conversation stays local; LangSearch supplies sources for general
              knowledge. PyTorch becomes the long-term brain once it can talk
              naturally.
            </p>
            <p>
              Gemini is reserved for Google Search, Gmail, Calendar, and Tasks.
            </p>
          </div>
        </aside>

        <section className="chat-panel" aria-label="Trust AI chat">
          <div className="messages" aria-live="polite">
            {messages.map((message) => (
              <article
                className={`message ${message.role}`}
                key={message.id}
              >
                <p className="message-label">
                  {message.role === "assistant" ? "Trust AI" : "You"}
                </p>
                <div className="message-body">{message.content}</div>
              </article>
            ))}

            {sending && (
              <article className="message assistant">
                <p className="message-label">Trust AI</p>
                <div className="typing" aria-label="Trust AI is thinking">
                  <span />
                  <span />
                  <span />
                </div>
              </article>
            )}
            <div ref={endRef} />
          </div>

          <form className="composer" onSubmit={submit}>
            <label htmlFor="message">Message Trust AI</label>
            <div className="composer-row">
              <textarea
                id="message"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="Ask a question or describe a goal…"
                rows={1}
                maxLength={4000}
                disabled={sending}
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
              >
                <SendIcon />
              </button>
            </div>
            <p className="composer-hint">Enter to send · Shift + Enter for a new line</p>
          </form>
        </section>
      </section>
    </main>
  );
}
