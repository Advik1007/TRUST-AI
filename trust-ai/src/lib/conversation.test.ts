import assert from "node:assert/strict";
import test from "node:test";

import {
  createReply,
  shouldUseGoogleSearch,
  type ChatMessage,
} from "./conversation";

const forbiddenPhrases = [
  "add gemini_api_key",
  "cloud study mode",
  "full chat",
  "i'm offline",
  "as an ai",
];

function assertClean(reply: string, input: string) {
  assert.notEqual(reply.trim().toLowerCase(), input.trim().toLowerCase());
  for (const phrase of forbiddenPhrases) {
    assert.ok(
      !reply.toLowerCase().includes(phrase),
      `Reply contains forbidden phrase: ${phrase}`,
    );
  }
}

test("hello receives a natural local reply", () => {
  const input = "hello";
  const reply = createReply([{ role: "user", content: input }]);

  assert.equal(reply, "Hey — I’m Trust AI. What would you like to get done?");
  assertClean(reply, input);
});

test("all-rounder writing requests follow a useful local path", () => {
  const input = "Can you help me write a difficult email?";
  const reply = createReply([{ role: "user", content: input }]);

  assert.match(reply, /Who is it for/);
  assert.match(reply, /tone/i);
  assertClean(reply, input);
});

test("general knowledge routes to Google Search with a local fallback", () => {
  const input = "explain me vasco da gama how he came to india";
  const messages: ChatMessage[] = [{ role: "user", content: input }];
  const reply = createReply(messages);

  assert.equal(shouldUseGoogleSearch(messages), true);
  assert.match(reply, /1498/);
  assert.match(reply, /Cape of Good Hope/);
  assert.match(reply, /Calicut/);
  assert.ok(!reply.toLowerCase().includes("google"));
  assert.ok(!reply.toLowerCase().includes("gemini"));
  assertClean(reply, input);
});

test("unmatched substantive requests route to Google Search", () => {
  const messages: ChatMessage[] = [
    { role: "user", content: "Vasco da Gama route to India" },
  ];

  assert.equal(shouldUseGoogleSearch(messages), true);
});

test("vague all-day science request asks all four questions first", () => {
  const input = "I want to study science all day. Make a plan.";
  const reply = createReply([{ role: "user", content: input }]);

  assert.equal(
    reply,
    "Before I build the schedule, I need four details:\n\n" +
      "1. What class or grade are you in?\n" +
      "2. Which science chapters or topics should the plan cover?\n" +
      "3. How many hours do you actually have?\n" +
      "4. Which exam or board are you preparing for?",
  );
  assertClean(reply, input);
});

test("study conversation becomes a timed plan after answers", () => {
  const messages: ChatMessage[] = [
    {
      role: "user",
      content: "I want to study science all day. Make a plan.",
    },
    {
      role: "assistant",
      content:
        "Before I build the schedule, I need four details:\n\n" +
        "1. What class or grade are you in?\n" +
        "2. Which science chapters or topics should the plan cover?\n" +
        "3. How many hours do you actually have?\n" +
        "4. Which exam or board are you preparing for?",
    },
    {
      role: "user",
      content:
        "Class 9, chapters Motion and Force, 4 hours, CBSE board exam.",
    },
  ];

  const reply = createReply(messages);

  assert.match(reply, /focused 4-hour plan/i);
  assert.match(reply, /9:00 AM–9:50 AM/);
  assert.match(reply, /CBSE/i);
  assertClean(reply, messages.at(-1)!.content);
});
