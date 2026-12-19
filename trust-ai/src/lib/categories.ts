import type { ChatMessage } from "./conversation";

export const MESSAGE_CATEGORIES = [
  "greeting",
  "identity",
  "thanks",
  "smalltalk",
  "study_plan",
  "study_help",
  "writing",
  "planning",
  "decision",
  "brainstorm",
  "productivity",
  "question",
  "history",
  "science",
  "current_events",
  "how_to",
  "definition",
  "gmail",
  "calendar",
  "tasks",
  "general",
] as const;

export type MessageCategory = (typeof MESSAGE_CATEGORIES)[number];

const STUDY_REQUEST =
  /\b(?:study|revise|revision|prepare|plan)\b[\s\S]*\bscience\b|\bscience\b[\s\S]*\b(?:study|revise|revision|prepare|plan)\b/i;

export function classifyMessage(
  text: string,
  messages: ChatMessage[] = [],
): MessageCategory {
  const value = text.trim().toLowerCase();

  if (
    messages
      .filter((message) => message.role === "user")
      .some((message) => STUDY_REQUEST.test(message.content)) ||
    STUDY_REQUEST.test(text)
  ) {
    return "study_plan";
  }

  if (/^(?:hi|hello|hey|hiya|good (?:morning|afternoon|evening))[!. ]*$/.test(value)) {
    return "greeting";
  }
  if (/\b(?:who are you|what are you|what can you do|capabilities)\b/.test(value)) {
    return "identity";
  }
  if (/\b(?:thank you|thanks|thx)\b/.test(value)) {
    return "thanks";
  }
  if (/\bhow are you\b/.test(value)) {
    return "smalltalk";
  }
  if (/\bgmail\b/.test(value) || /\b(?:send|check)\b[\s\S]*\b(?:e-?mail|inbox)\b/.test(value)) {
    return "gmail";
  }
  if (/\b(?:calendar|meeting|appointment)\b/.test(value)) {
    return "calendar";
  }
  if (/\b(?:google tasks?|add a task|remind me)\b/.test(value)) {
    return "tasks";
  }
  if (/\b(?:write|draft|rewrite|reply)\b/.test(value)) {
    return "writing";
  }
  if (
    /\b(?:plan|organize|schedule)\b/.test(value) &&
    /\b(?:day|week|time|routine)\b/.test(value)
  ) {
    return "planning";
  }
  if (/\b(?:decide|choose|compare|which should)\b/.test(value)) {
    return "decision";
  }
  if (/\b(?:brainstorm|ideas?|suggestions?)\b/.test(value)) {
    return "brainstorm";
  }
  if (
    /\b(?:tasks?|to-?do|overwhelmed|productive|productivity|prioriti[sz]e)\b/.test(
      value,
    )
  ) {
    return "productivity";
  }
  if (/\b(?:homework|assignment|chapter|exam|quiz|solve|derive)\b/.test(value)) {
    return "study_help";
  }
  if (/\b(?:today|latest|news|current|this week|recent)\b/.test(value)) {
    return "current_events";
  }
  if (/\b(?:history|came to|voyage|empire|war|independence|who was)\b/.test(value)) {
    return "history";
  }
  if (/\b(?:photosynthesis|atom|force|motion|gravity|chemical|biology|physics|science)\b/.test(value)) {
    return "science";
  }
  if (/^(?:how (?:do|does|can|to)|how to)\b/.test(value) || /\bhow to\b/.test(value)) {
    return "how_to";
  }
  if (/^(?:what is|what's|define|definition of)\b/.test(value) || /\bwhat is\b/.test(value)) {
    return "definition";
  }
  if (
    value.endsWith("?") ||
    /\b(?:explain|tell me about|who|what|when|where|why|how)\b/.test(value)
  ) {
    return "question";
  }

  return "general";
}

export function isSearchCategory(category: MessageCategory) {
  return (
    category === "question" ||
    category === "history" ||
    category === "science" ||
    category === "current_events" ||
    category === "how_to" ||
    category === "definition" ||
    category === "study_help" ||
    category === "general"
  );
}
