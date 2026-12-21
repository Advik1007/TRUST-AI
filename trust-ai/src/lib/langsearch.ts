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

function searchKey() {
  return (
    process.env.LANGSEARCH_API_KEY?.trim() ||
    process.env.GOOGLE_SEARCH_API?.trim() ||
    ""
  );
}

export async function searchWithLangSearch(
  query: string,
): Promise<KnowledgeSource[]> {
  const apiKey = searchKey();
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
      count: 5,
      freshness: "noLimit",
      contents: { highlights: true },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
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
    .slice(0, 4);
}

export function formatLangSearchReply(sources: KnowledgeSource[]) {
  if (sources.length === 0) {
    throw new Error("LangSearch returned no usable sources.");
  }

  const evidence = sources.map((source) => source.evidence).join("\n\n");
  const citations = sources
    .map((source, index) => `${index + 1}. ${source.title} — ${source.url}`)
    .join("\n");

  return `${evidence}\n\nSources:\n${citations}`;
}
