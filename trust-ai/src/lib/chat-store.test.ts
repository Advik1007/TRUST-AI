import assert from "node:assert/strict";
import test from "node:test";

import {
  CHAT_STORE_KEY,
  deleteChat,
  emptyStore,
  loadStore,
  parseStore,
  renameChat,
  saveStore,
  titleFromMessage,
  upsertChat,
} from "./chat-store";

function memoryStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial) data.set(CHAT_STORE_KEY, initial);
  return {
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}

test("chat titles stay short and readable", () => {
  assert.equal(titleFromMessage("  hello  "), "hello");
  assert.match(
    titleFromMessage("today study plan science whole day and more extra words"),
    /…$/,
  );
});

test("saved chats, active chat, and voice setting survive a reload", () => {
  const storage = memoryStorage();
  const chat = {
    id: "chat-1",
    title: "hello",
    createdAt: 1,
    updatedAt: 2,
    messages: [
      { id: "m1", role: "user" as const, content: "hello" },
      {
        id: "m2",
        role: "assistant" as const,
        content: "Hey — I’m Trust AI. What would you like to get done?",
      },
    ],
  };

  const saved = upsertChat(
    {
      ...emptyStore(),
      settings: { enterToSend: true, voiceEnabled: false },
    },
    chat,
  );
  saveStore(storage, saved);

  const loaded = loadStore(storage);
  assert.equal(loaded.activeChatId, "chat-1");
  assert.equal(loaded.chats[0]?.messages[1]?.content.includes("Trust AI"), true);
  assert.equal(loaded.settings.voiceEnabled, false);
});

test("rename and delete keep the remaining history intact", () => {
  const first = {
    id: "a",
    title: "First",
    createdAt: 1,
    updatedAt: 1,
    messages: [{ id: "m1", role: "user" as const, content: "hello" }],
  };
  const second = {
    id: "b",
    title: "Second",
    createdAt: 2,
    updatedAt: 2,
    messages: [{ id: "m2", role: "user" as const, content: "plan" }],
  };

  const renamed = renameChat(upsertChat(upsertChat(emptyStore(), first), second), "a", "Morning");
  assert.equal(renamed.chats.find((chat) => chat.id === "a")?.title, "Morning");

  const deleted = deleteChat(renamed, "b");
  assert.equal(deleted.chats.length, 1);
  assert.equal(deleted.chats[0]?.id, "a");
  assert.equal(deleted.activeChatId, null);
});

test("broken storage falls back to an empty store", () => {
  assert.deepEqual(parseStore("{not json"), emptyStore());
});
