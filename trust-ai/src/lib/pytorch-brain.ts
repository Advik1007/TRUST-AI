import { createReply, type ChatMessage } from "./conversation";
import {
  classifyMessage,
  isSearchCategory,
  type MessageCategory,
} from "./categories";

export type BrainResult = {
  category: MessageCategory;
  knows: boolean;
  reply: string | null;
};

export function askPytorchBrain(messages: ChatMessage[]): BrainResult {
  const latest = messages.filter((message) => message.role === "user").at(-1);
  const category = classifyMessage(latest?.content ?? "", messages);

  if (!latest) {
    return {
      category: "general",
      knows: true,
      reply: "What would you like to work on?",
    };
  }

  if (!isSearchCategory(category)) {
    return {
      category,
      knows: true,
      reply: createReply(messages),
    };
  }

  return { category, knows: false, reply: null };
}
