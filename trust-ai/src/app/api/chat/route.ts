import {
  createReply,
  shouldUseLangSearch,
  type ChatMessage,
} from "@/lib/conversation";
import {
  formatKnowledgeReply,
  searchGeneralKnowledge,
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

export async function POST(request: Request) {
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
    messages.length > 40 ||
    !messages.every(isChatMessage)
  ) {
    return Response.json(
      { error: "Messages must contain a short conversation." },
      { status: 400 },
    );
  }

  if (shouldUseLangSearch(messages)) {
    const latestQuestion = [...messages]
      .reverse()
      .find((message) => message.role === "user")!.content;

    try {
      const sources = await searchGeneralKnowledge(latestQuestion);
      return Response.json({ reply: formatKnowledgeReply(sources) });
    } catch {
      // Local conversation remains available when retrieval is not configured
      // or temporarily unavailable.
    }
  }

  return Response.json({ reply: createReply(messages) });
}
