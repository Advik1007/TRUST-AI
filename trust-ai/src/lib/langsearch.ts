import "server-only";

type LangSearchResult = {
  name?: string | null;
  url?: string | null;
  snippet?: string | null;
  text?: string | null;
  highlights?: string[];
};

type LangSearchResponse = {
  data?: {
    webPages?: {
      value?: LangSearchResult[];
    };
  };
};

export type KnowledgeSource = {
  title: string;
  url: string;
  evidence: string;
};

export async function searchGeneralKnowledge(
  query: string,
): Promise<KnowledgeSource[]> {
  const apiKey = process.env.GOOGLE_SEARCH_API;
  if (!apiKey) {
    throw new Error("LangSearch is not configured.");
  }

  const response = await fetch("https://api.langsearch.com/v1/web-search", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      count: 4,
      contents: {
        highlights: true,
        text: { maxCharacters: 1200 },
      },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });

  if (!response.ok) {
    throw new Error(`LangSearch failed with status ${response.status}.`);
  }

  const payload = (await response.json()) as LangSearchResponse;
  const results = payload.data?.webPages?.value ?? [];

  return results
    .map((result) => {
      const evidence =
        result.highlights?.find((highlight) => highlight.trim().length > 20) ??
        result.snippet ??
        result.text ??
        "";

      return {
        title: result.name?.trim() || "Source",
        url: result.url?.trim() || "",
        evidence: evidence.replace(/\s+/g, " ").trim(),
      };
    })
    .filter((result) => result.url && result.evidence)
    .slice(0, 3);
}

export function formatKnowledgeReply(sources: KnowledgeSource[]) {
  if (sources.length === 0) {
    throw new Error("LangSearch returned no usable sources.");
  }

  const evidence = sources
    .map((source) => `• ${source.evidence}`)
    .join("\n\n");
  const citations = sources
    .map((source, index) => `${index + 1}. ${source.title} — ${source.url}`)
    .join("\n");

  return `Here’s a concise explanation based on current sources:\n\n${evidence}\n\nSources:\n${citations}`;
}
