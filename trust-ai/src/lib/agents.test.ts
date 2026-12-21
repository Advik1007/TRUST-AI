import assert from "node:assert/strict";
import test from "node:test";

import { TRUST_AGENTS } from "./agents";

test("Trust AI lists every working agent", () => {
  const names = TRUST_AGENTS.map((agent) => agent.name);
  for (const name of [
    "Chat",
    "Study",
    "Writing",
    "Planning",
    "Decisions",
    "Ideas",
    "Tasks",
    "Search",
    "Gmail",
    "Calendar",
    "Google Tasks",
  ]) {
    assert.ok(names.includes(name), `Missing agent: ${name}`);
  }
  assert.equal(new Set(TRUST_AGENTS.map((agent) => agent.id)).size, TRUST_AGENTS.length);
});
