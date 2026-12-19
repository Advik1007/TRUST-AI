import {
  createReply,
  shouldUseGoogleSearch,
  type ChatMessage,
} from "@/lib/conversation";
import { answerWithGoogleSearch } from "@/lib/google-search";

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

  if (shouldUseGoogleSearch(messages)) {
    const latestQuestion = [...messages]
      .reverse()
      .find((message) => message.role === "user")!.content;

    try {
      return Response.json({
        reply: await answerWithGoogleSearch(latestQuestion),
      });
    } catch (error) {
      console.error(
        "Google Search grounding failed:",
        error instanceof Error ? error.message : "Unknown error",
      );
      return Response.json({
        reply:
          "I couldn’t reach Google Search for a reliable answer just now. Please try that question again in a moment.",
      });
    }
  }

  return Response.json({ reply: createReply(messages) });
}
