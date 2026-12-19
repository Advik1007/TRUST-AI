import {
  formatKnowledgeReply,
  searchGeneralKnowledge,
} from "@/lib/langsearch";

export async function POST(request: Request) {
  let query = "";

  try {
    const body = (await request.json()) as { query?: unknown };
    query = typeof body.query === "string" ? body.query.trim() : "";
  } catch {
    return Response.json({ error: "Send a valid JSON request." }, { status: 400 });
  }

  if (!query || query.length > 300) {
    return Response.json(
      { error: "Search needs a query under 300 characters." },
      { status: 400 },
    );
  }

  try {
    const sources = await searchGeneralKnowledge(query);
    return Response.json({
      reply: formatKnowledgeReply(sources),
      sources,
    });
  } catch {
    return Response.json(
      { error: "General knowledge search is unavailable right now." },
      { status: 503 },
    );
  }
}
