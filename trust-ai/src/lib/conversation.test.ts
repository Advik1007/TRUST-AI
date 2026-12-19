import assert from "node:assert/strict";
import test from "node:test";

import { classifyMessage, MESSAGE_CATEGORIES } from "./categories";
import { createReply, type ChatMessage } from "./conversation";
import { askPytorchBrain } from "./pytorch-brain";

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

  assert.equal(classifyMessage(input), "greeting");
  assert.equal(askPytorchBrain([{ role: "user", content: input }]).knows, true);
  assert.equal(reply, "Hey — I’m Trust AI. What would you like to get done?");
  assertClean(reply, input);
});

test("all-rounder writing requests follow a useful local path", () => {
  const input = "Can you help me write a difficult email?";
  const reply = createReply([{ role: "user", content: input }]);

  assert.equal(classifyMessage(input), "writing");
  assert.match(reply, /Who is it for/);
  assert.match(reply, /tone/i);
  assertClean(reply, input);
});

test("general knowledge is classified and left for search when PyTorch does not know", () => {
  const input = "explain me vasco da gama how he came to india";
  const messages: ChatMessage[] = [{ role: "user", content: input }];
  const brain = askPytorchBrain(messages);

  assert.ok(MESSAGE_CATEGORIES.length >= 10 && MESSAGE_CATEGORIES.length <= 21);
  assert.equal(brain.category, "history");
  assert.equal(brain.knows, false);
});

test("unmatched substantive requests are treated as searchable", () => {
  const messages: ChatMessage[] = [
    { role: "user", content: "Vasco da Gama route to India" },
  ];
  const brain = askPytorchBrain(messages);

  assert.equal(brain.knows, false);
  assert.ok(["history", "question", "general"].includes(brain.category));
});

test("vague all-day science request asks all four questions first", () => {
  const input = "I want to study science all day. Make a plan.";
  const reply = createReply([{ role: "user", content: input }]);

  assert.equal(classifyMessage(input), "study_plan");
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
  assert.match(reply, /1:00 PM/);
  assert.equal(reply.includes("**"), false);
  assert.match(reply, /CBSE/i);
  assertClean(reply, messages.at(-1)!.content);
});

test("thanks after a finished study plan is not treated as another plan", () => {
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
    {
      role: "assistant",
      content:
        "Here’s a focused 4-hour plan for CBSE, set at the right level for class 9:\n\n9:00 AM–9:50 AM — Learn and annotate Motion and Force",
    },
    { role: "user", content: "Thanks" },
  ];

  const reply = createReply(messages);
  assert.equal(classifyMessage("Thanks", messages), "thanks");
  assert.equal(reply, "You’re welcome. What should we tackle next?");
});

test("newline study answers still produce a plan", () => {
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
      content: "9\nMotion and Force\n4 hours\nCBSE",
    },
  ];

  const reply = createReply(messages);
  assert.match(reply, /focused 4-hour plan/i);
  assert.match(reply, /Motion and Force/);
});
