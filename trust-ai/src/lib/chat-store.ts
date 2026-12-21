export const CHAT_STORE_KEY = "trust-ai.chats.v1";

export type StoredMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export type StoredChat = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: StoredMessage[];
};

export type ChatSettings = {
  enterToSend: boolean;
  voiceEnabled: boolean;
};

export type ChatStoreState = {
  version: 1;
  activeChatId: string | null;
  chats: StoredChat[];
  settings: ChatSettings;
};

export const DEFAULT_SETTINGS: ChatSettings = {
  enterToSend: true,
  voiceEnabled: true,
};

type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function emptyStore(): ChatStoreState {
  return {
    version: 1,
    activeChatId: null,
    chats: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function titleFromMessage(text: string) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "New chat";
  return cleaned.length > 42 ? `${cleaned.slice(0, 42).trim()}…` : cleaned;
}

function isStoredMessage(value: unknown): value is StoredMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    typeof message.id === "string" &&
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string" &&
    message.content.trim().length > 0
  );
}

function isStoredChat(value: unknown): value is StoredChat {
  if (!value || typeof value !== "object") return false;
  const chat = value as Record<string, unknown>;
  return (
    typeof chat.id === "string" &&
    typeof chat.title === "string" &&
    typeof chat.createdAt === "number" &&
    typeof chat.updatedAt === "number" &&
    Array.isArray(chat.messages) &&
    chat.messages.every(isStoredMessage)
  );
}

export function parseStore(raw: string | null): ChatStoreState {
  if (!raw) return emptyStore();

  try {
    const parsed = JSON.parse(raw) as Partial<ChatStoreState>;
    const chats = Array.isArray(parsed.chats)
      ? parsed.chats.filter(isStoredChat)
      : [];
    const activeChatId =
      typeof parsed.activeChatId === "string" &&
      chats.some((chat) => chat.id === parsed.activeChatId)
        ? parsed.activeChatId
        : null;
    const settings = parsed.settings ?? DEFAULT_SETTINGS;

    return {
      version: 1,
      activeChatId,
      chats: chats.sort((left, right) => right.updatedAt - left.updatedAt),
      settings: {
        enterToSend:
          typeof settings.enterToSend === "boolean"
            ? settings.enterToSend
            : DEFAULT_SETTINGS.enterToSend,
        voiceEnabled:
          typeof settings.voiceEnabled === "boolean"
            ? settings.voiceEnabled
            : DEFAULT_SETTINGS.voiceEnabled,
      },
    };
  } catch {
    return emptyStore();
  }
}

export function loadStore(storage: StorageLike): ChatStoreState {
  return parseStore(storage.getItem(CHAT_STORE_KEY));
}

export function saveStore(storage: StorageLike, state: ChatStoreState) {
  storage.setItem(
    CHAT_STORE_KEY,
    JSON.stringify({
      version: 1,
      activeChatId: state.activeChatId,
      chats: state.chats,
      settings: state.settings,
    }),
  );
}

export function upsertChat(
  state: ChatStoreState,
  chat: StoredChat,
): ChatStoreState {
  const others = state.chats.filter((item) => item.id !== chat.id);
  return {
    ...state,
    activeChatId: chat.id,
    chats: [chat, ...others].sort((left, right) => right.updatedAt - left.updatedAt),
  };
}

export function renameChat(
  state: ChatStoreState,
  chatId: string,
  title: string,
): ChatStoreState {
  const nextTitle = title.replace(/\s+/g, " ").trim().slice(0, 80);
  if (!nextTitle) return state;

  return {
    ...state,
    chats: state.chats.map((chat) =>
      chat.id === chatId
        ? { ...chat, title: nextTitle, updatedAt: Date.now() }
        : chat,
    ),
  };
}

export function deleteChat(state: ChatStoreState, chatId: string): ChatStoreState {
  const chats = state.chats.filter((chat) => chat.id !== chatId);
  return {
    ...state,
    chats,
    activeChatId: state.activeChatId === chatId ? null : state.activeChatId,
  };
}

const SERVER_STORE = emptyStore();
let clientStore = SERVER_STORE;
let clientReady = false;
const listeners = new Set<() => void>();

function emitStore() {
  for (const listener of listeners) listener();
}

export function subscribeChatStore(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getChatStoreSnapshot() {
  if (!clientReady && typeof window !== "undefined") {
    clientStore = loadStore(window.localStorage);
    clientReady = true;
  }
  return clientStore;
}

export function getServerChatStoreSnapshot() {
  return SERVER_STORE;
}

export function writeChatStore(
  updater: (current: ChatStoreState) => ChatStoreState,
) {
  clientStore = updater(getChatStoreSnapshot());
  if (typeof window !== "undefined") {
    saveStore(window.localStorage, clientStore);
  }
  emitStore();
}
