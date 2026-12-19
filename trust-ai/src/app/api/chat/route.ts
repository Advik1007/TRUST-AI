import { createReply, type ChatMessage } from "@/lib/conversation";
import { askPytorchBrain } from "@/lib/pytorch-brain";
import {
  formatLangSearchReply,
  searchWithLangSearch,
} from "@/lib/langsearch";

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  return (
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string" &&
    message.content.trim().length > 0 &&
    message.content.length <= 4_000
  );
}

function searchQuery(messages: ChatMessage[]) {
  return messages
    .filter((message) => message.role === "user")
    .slice(-3)
    .map((message) => message.content.trim())
    .join("\n");
}

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > 32_000) {
    return Response.json({ error: "That conversation is too large." }, { status: 413 });
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Send a valid JSON request." }, { status: 400 });
  }

  const messages =
    payload &&
    typeof payload === "object" &&
    Array.isArray((payload as Record<string, unknown>).messages)
      ? (payload as { messages: unknown[] }).messages
      : [];

  if (
    messages.length === 0 ||
    messages.length > 80 ||
    !messages.every(isChatMessage)
  ) {
    return Response.json(
      { error: "Messages must contain a short conversation." },
      { status: 400 },
    );
  }

  const recent = messages.slice(-24);
  const brain = askPytorchBrain(recent);
  if (brain.knows && brain.reply) {
    return Response.json({
      reply: brain.reply,
      category: brain.category,
      source: "local",
    });
  }

  try {
    const sources = await searchWithLangSearch(searchQuery(recent));
    return Response.json({
      reply: formatLangSearchReply(sources),
      category: brain.category,
      source: "search",
    });
  } catch (error) {
    console.error(
      "LangSearch failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    const fallback = createReply(recent);
    if (/\bvasco da gama\b/i.test(searchQuery(recent))) {
      return Response.json({
        reply: `${fallback}\n\nSearch was unavailable, so this is a local summary.`,
        category: brain.category,
        source: "local-fallback",
      });
    }

    return Response.json({
      reply:
        "I couldn’t reach search for a reliable answer just now. Please try that question again in a moment.",
      category: brain.category,
      source: "search-unavailable",
    });
  }
}
