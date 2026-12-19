export const TRUST_ARCHITECTURE = {
  conversation: {
    runtime: "local",
    model: "deterministic",
  },
  longTermBrain: {
    framework: "PyTorch",
    status: "planned",
    activationRule:
      "Use only after it can sustain natural conversation and pass response evaluations.",
  },
  generalKnowledge: {
    provider: "Google Search grounding",
    secret: "GOOGLE_SEARCH_API",
  },
  gemini: {
    role: "google-tools-only",
    allowedTools: ["google-search", "gmail", "google-calendar", "google-tasks"],
  },
} as const;
