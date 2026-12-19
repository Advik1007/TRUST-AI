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

  const brain = askPytorchBrain(messages);
  if (brain.knows && brain.reply) {
    return Response.json({ reply: brain.reply, category: brain.category });
  }

  const latestQuestion = [...messages]
    .reverse()
    .find((message) => message.role === "user")!.content;

  try {
    const sources = await searchWithLangSearch(latestQuestion);
    return Response.json({
      reply: formatLangSearchReply(sources),
      category: brain.category,
    });
  } catch (error) {
    console.error(
      "LangSearch failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    const fallback = createReply(messages);
    if (
      fallback !==
      "I can help make that concrete. Tell me the outcome you want and any constraints that matter, and I’ll suggest a clear next step."
    ) {
      return Response.json({ reply: fallback, category: brain.category });
    }

    return Response.json({
      reply:
        "I couldn’t reach search for a reliable answer just now. Please try that question again in a moment.",
      category: brain.category,
    });
  }
}
