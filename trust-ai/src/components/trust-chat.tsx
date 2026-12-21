"use client";

import {
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import {
  deleteChat,
  getChatStoreSnapshot,
  getServerChatStoreSnapshot,
  renameChat,
  subscribeChatStore,
  titleFromMessage,
  upsertChat,
  writeChatStore,
  type StoredChat,
  type StoredMessage,
} from "@/lib/chat-store";
import { TRUST_AGENTS, type TrustAgent } from "@/lib/agents";
import { playClickSound, speakReply, stopSpeaking } from "@/lib/voice";

const WELCOME =
  "Hi — I’m Trust AI. Bring me a question, plan, draft, decision, or anything you want to make clearer.";
const EMPTY_MESSAGES: StoredMessage[] = [];

function SendIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path
        d="m5 12 14-7-4.8 14-2.5-5.2L5 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="m11.7 13.8 3.2-3.1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function createId() {
  return crypto.randomUUID();
}

export function TrustChat() {
  const store = useSyncExternalStore(
    subscribeChatStore,
    getChatStoreSnapshot,
    getServerChatStoreSnapshot,
  );
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const activeChat = useMemo(
    () => store.chats.find((chat) => chat.id === store.activeChatId) ?? null,
    [store.activeChatId, store.chats],
  );
  const messages = activeChat?.messages ?? EMPTY_MESSAGES;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  function withClick(action: () => void) {
    if (store.settings.voiceEnabled) {
      playClickSound();
    }
    action();
  }

  function startNewChat() {
    stopSpeaking();
    setInput("");
    setActiveAgentId(null);
    setRenamingId(null);
    setSidebarOpen(false);
    writeChatStore((current) => ({ ...current, activeChatId: null }));
  }

  function chooseAgent(agent: TrustAgent) {
    stopSpeaking();
    setActiveAgentId(agent.id);
    setInput(agent.prompt);
    setRenamingId(null);
    setSidebarOpen(false);
    writeChatStore((current) => ({ ...current, activeChatId: null }));
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function openChat(chatId: string) {
    stopSpeaking();
    setRenamingId(null);
    setSidebarOpen(false);
    writeChatStore((current) => ({ ...current, activeChatId: chatId }));
  }

  function beginRename(chat: StoredChat) {
    setRenamingId(chat.id);
    setRenameValue(chat.title);
  }

  function commitRename() {
    if (!renamingId) return;
    writeChatStore((current) => renameChat(current, renamingId, renameValue));
    setRenamingId(null);
  }

  function removeChat(chatId: string) {
    stopSpeaking();
    writeChatStore((current) => deleteChat(current, chatId));
    if (renamingId === chatId) setRenamingId(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const voiceEnabled = store.settings.voiceEnabled;
    if (voiceEnabled) {
      playClickSound();
    }

    const userMessage: StoredMessage = {
      id: createId(),
      role: "user",
      content: text,
    };
    const existing = activeChat;
    const nextMessages = [...(existing?.messages ?? []), userMessage];
    const chatId = existing?.id ?? createId();
    const now = Date.now();
    const draft: StoredChat = {
      id: chatId,
      title: existing?.title ?? titleFromMessage(text),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      messages: nextMessages,
    };

    setInput("");
    setSending(true);
    writeChatStore((current) => upsertChat(current, draft));

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.slice(-24).map(({ role, content }) => ({
            role,
            content,
          })),
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error ?? "No reply");
      }

      const reply = data.reply;
      const assistantMessage: StoredMessage = {
        id: createId(),
        role: "assistant",
        content: reply,
      };

      writeChatStore((current) => {
        const chat = current.chats.find((item) => item.id === chatId) ?? draft;
        return upsertChat(current, {
          ...chat,
          updatedAt: Date.now(),
          messages: [...chat.messages, assistantMessage],
        });
      });

      if (voiceEnabled) {
        speakReply(reply);
      }
    } catch {
      const fallback =
        "Something interrupted that request. Your message is still here, so you can try sending it again.";
      writeChatStore((current) => {
        const chat = current.chats.find((item) => item.id === chatId) ?? draft;
        return upsertChat(current, {
          ...chat,
          updatedAt: Date.now(),
          messages: [
            ...chat.messages,
            { id: createId(), role: "assistant", content: fallback },
          ],
        });
      });
      if (voiceEnabled) {
        speakReply(fallback);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <main className={`shell ${sidebarOpen ? "sidebar-open" : ""}`}>
      <aside className="sidebar" aria-label="Saved chats">
        <div className="sidebar-brand">
          <p className="eyebrow">TRUST 1.0</p>
          <h1>Trust AI</h1>
        </div>

        <button
          type="button"
          className="new-chat"
          onClick={() => withClick(startNewChat)}
        >
          New chat
        </button>

        <p className="sidebar-label">Agents</p>
        <div className="agent-list">
          {TRUST_AGENTS.map((agent) => (
            <button
              key={agent.id}
              type="button"
              className={`agent-card ${activeAgentId === agent.id ? "active" : ""}`}
              onClick={() => withClick(() => chooseAgent(agent))}
            >
              <span className="agent-name">
                {agent.name}
                {agent.planned ? <em>Planned</em> : null}
              </span>
              <span className="agent-summary">{agent.summary}</span>
            </button>
          ))}
        </div>

        <p className="sidebar-label">Recent</p>
        <nav className="chat-list">
          {store.chats.length === 0 ? (
            <p className="empty-history">Saved chats will appear here.</p>
          ) : (
            store.chats.map((chat) => (
              <div
                key={chat.id}
                className={`chat-item ${chat.id === store.activeChatId ? "active" : ""}`}
              >
                {renamingId === chat.id ? (
                  <form
                    className="rename-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      withClick(commitRename);
                    }}
                  >
                    <input
                      value={renameValue}
                      onChange={(event) => setRenameValue(event.target.value)}
                      aria-label="Rename chat"
                      maxLength={80}
                      autoFocus
                    />
                    <button type="submit">Save</button>
                  </form>
                ) : (
                  <>
                    <button
                      type="button"
                      className="chat-open"
                      onClick={() => withClick(() => openChat(chat.id))}
                    >
                      {chat.title}
                    </button>
                    <div className="chat-actions">
                      <button
                        type="button"
                        onClick={() => withClick(() => beginRename(chat))}
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => withClick(() => removeChat(chat.id))}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </nav>

        <button
          type="button"
          className="settings-launch"
          onClick={() => withClick(() => setSettingsOpen(true))}
        >
          Settings
        </button>
      </aside>

      <section className="stage">
        <header className="topbar">
          <button
            type="button"
            className="menu-button"
            aria-label="Open saved chats"
            onClick={() => withClick(() => setSidebarOpen((open) => !open))}
          >
            Menu
          </button>
          <div>
            <p className="eyebrow">TRUST 1.0</p>
            <h2>{activeChat?.title ?? "New chat"}</h2>
          </div>
          <div className="status">
            <span aria-hidden="true" />
            Ready
          </div>
        </header>

        <section className="chat-panel" aria-label="Trust AI chat">
          <div className="messages" aria-live="polite">
            {messages.length === 0 ? (
              <div className="empty-state">
                <p className="eyebrow">TRUST AI</p>
                <h3>Hello</h3>
                <p>{WELCOME}</p>
                <div className="agent-grid">
                  {TRUST_AGENTS.map((agent) => (
                    <button
                      key={agent.id}
                      type="button"
                      className={`agent-card ${activeAgentId === agent.id ? "active" : ""}`}
                      onClick={() => withClick(() => chooseAgent(agent))}
                    >
                      <span className="agent-name">
                        {agent.name}
                        {agent.planned ? <em>Planned</em> : null}
                      </span>
                      <span className="agent-summary">{agent.summary}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <article className={`message ${message.role}`} key={message.id}>
                  <p className="message-label">
                    {message.role === "assistant" ? "Trust AI" : "You"}
                  </p>
                  <div className="message-body">{message.content}</div>
                </article>
              ))
            )}

            {sending ? (
              <article className="message assistant">
                <p className="message-label">Trust AI</p>
                <div className="typing" aria-label="Trust AI is thinking">
                  <span />
                  <span />
                  <span />
                </div>
              </article>
            ) : null}
            <div ref={endRef} />
          </div>

          <form className="composer" onSubmit={submit}>
            <label htmlFor="message">Message Trust AI</label>
            <div className="composer-row">
              <textarea
                id="message"
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    store.settings.enterToSend &&
                    event.key === "Enter" &&
                    !event.shiftKey
                  ) {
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
            <p className="composer-hint">
              {store.settings.enterToSend
                ? "Enter to send · Shift + Enter for a new line"
                : "Use Send to submit · Enter adds a new line"}
            </p>
          </form>
        </section>
      </section>

      {settingsOpen ? (
        <div className="settings-backdrop">
          <section
            className="settings-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
          >
            <div className="settings-head">
              <h2 id="settings-title">Settings</h2>
              <button
                type="button"
                onClick={() => withClick(() => setSettingsOpen(false))}
              >
                Close
              </button>
            </div>

            <label className="setting-row">
              <span>
                <strong>Voice</strong>
                <small>Play a click sound and read replies aloud.</small>
              </span>
              <input
                type="checkbox"
                checked={store.settings.voiceEnabled}
                onChange={(event) => {
                  const voiceEnabled = event.target.checked;
                  if (voiceEnabled) playClickSound();
                  else stopSpeaking();
                  writeChatStore((current) => ({
                    ...current,
                    settings: { ...current.settings, voiceEnabled },
                  }));
                }}
              />
            </label>

            <label className="setting-row">
              <span>
                <strong>Enter to send</strong>
                <small>Press Enter to send a message.</small>
              </span>
              <input
                type="checkbox"
                checked={store.settings.enterToSend}
                onChange={(event) => {
                  const enterToSend = event.target.checked;
                  if (store.settings.voiceEnabled) playClickSound();
                  writeChatStore((current) => ({
                    ...current,
                    settings: { ...current.settings, enterToSend },
                  }));
                }}
              />
            </label>

            <button
              type="button"
              className="danger"
              onClick={() =>
                withClick(() => {
                  stopSpeaking();
                  writeChatStore((current) => ({
                    ...current,
                    activeChatId: null,
                    chats: [],
                  }));
                })
              }
            >
              Clear saved chats
            </button>

            <p className="settings-note">
              Chats and settings stay in this browser. Gmail, Calendar, and Tasks
              connectors are planned.
            </p>
          </section>
        </div>
      ) : null}
    </main>
  );
}
