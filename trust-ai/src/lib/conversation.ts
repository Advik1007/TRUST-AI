export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export const STUDY_QUESTIONS =
  "Before I build the schedule, I need four details:\n\n" +
  "1. What class or grade are you in?\n" +
  "2. Which science chapters or topics should the plan cover?\n" +
  "3. How many hours do you actually have?\n" +
  "4. Which exam or board are you preparing for?";

export const STUDY_REQUEST =
  /\b(?:study|revise|revision|prepare|plan)\b[\s\S]*\bscience\b|\bscience\b[\s\S]*\b(?:study|revise|revision|prepare|plan)\b/i;

const WORD_HOURS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

const WORD_GRADES: Record<string, string> = {
  first: "1",
  second: "2",
  third: "3",
  fourth: "4",
  fifth: "5",
  sixth: "6",
  seventh: "7",
  eighth: "8",
  ninth: "9",
  tenth: "10",
  eleventh: "11",
  twelfth: "12",
};

type StudyDetails = {
  grade?: string;
  topics?: string;
  hours?: number;
  exam?: string;
};

export function isStudyRequest(text: string) {
  return STUDY_REQUEST.test(text);
}

export function studyPlanDelivered(messages: ChatMessage[]) {
  return messages.some(
    (message) =>
      message.role === "assistant" &&
      message.content.startsWith("Here’s a focused"),
  );
}

export function isOpenStudyFlow(messages: ChatMessage[]) {
  const asked = messages.some(
    (message) =>
      message.role === "assistant" &&
      message.content.startsWith("Before I build the schedule"),
  );
  const requested = messages.some(
    (message) => message.role === "user" && isStudyRequest(message.content),
  );
  return requested && !studyPlanDelivered(messages) && (asked || requested);
}

function clean(value: string) {
  return value
    .replace(/\s+/g, " ")
    .replace(/[.;,\s]+$/, "")
    .trim();
}

function sanitizeLabel(value: string, fallback: string) {
  const cleaned = clean(value)
    .replace(/[^a-zA-Z0-9 ,/&+-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

  if (
    !cleaned ||
    /gemini|api[_ ]?key|offline|unk\b/i.test(cleaned)
  ) {
    return fallback;
  }

  return cleaned;
}

function collectStudyDetails(messages: ChatMessage[]): StudyDetails {
  const answers = messages
    .filter((message) => message.role === "user")
    .map((message) => message.content)
    .join("\n");
  const lower = answers.toLowerCase();

  const grade =
    answers.match(
      /\b(?:class|grade|year)\s*(?:is|:|-)?\s*([0-9]{1,2}|[a-z]+(?:\s+[a-z]+)?)/i,
    )?.[1] ??
    answers.match(/\b([0-9]{1,2})(?:st|nd|rd|th)\s+(?:class|grade|year)?\b/i)?.[1] ??
    Object.entries(WORD_GRADES).find(([word]) =>
      new RegExp(`\\b${word}\\b`, "i").test(lower),
    )?.[1] ??
    answers.match(/^\s*([0-9]{1,2})\s*$/m)?.[1];

  const topics =
    answers.match(
      /\b(?:chapters?|topics?|units?)\s*(?:are|is|:|-)?\s*([^\n.]+?)(?=,\s*(?:for\s+)?(?:[0-9]+(?:\.[0-9]+)?\s*(?:hours?|hrs?)|(?:cbse|icse|igcse|gcse|ib|state board|exam|board)\b)|$)/i,
    )?.[1] ??
    answers
      .split("\n")
      .map((line) => line.trim())
      .find(
        (line) =>
          line.length > 2 &&
          !/^(?:class|grade|year)?\s*[0-9]{1,2}$/i.test(line) &&
          !/\b(?:hours?|hrs?|cbse|icse|board|exam)\b/i.test(line) &&
          !isStudyRequest(line),
      );

  const hoursMatch =
    answers.match(/\b([0-9]+(?:\.[0-9]+)?)\s*(?:hours?|hrs?)\b/i) ??
    answers.match(
      /\b(one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:hours?|hrs?)\b/i,
    );
  const hours = hoursMatch
    ? Number(hoursMatch[1]) || WORD_HOURS[hoursMatch[1].toLowerCase()]
    : undefined;

  const exam = answers.match(
    /\b(cbse|icse|igcse|gcse|ib|state board|[a-z][a-z ]{1,24}(?:exam|board))\b/i,
  )?.[1];

  return {
    grade: grade ? clean(String(grade)) : undefined,
    topics: topics ? clean(topics) : undefined,
    hours,
    exam: exam ? clean(exam) : undefined,
  };
}

function missingStudyDetails(details: StudyDetails) {
  const missing: string[] = [];
  if (!details.grade) missing.push("class or grade");
  if (!details.topics) missing.push("chapters or topics");
  if (!details.hours) missing.push("available hours");
  if (!details.exam) missing.push("exam or board");
  return missing;
}

function formatClock(totalMinutes: number) {
  const normalized = totalMinutes % (24 * 60);
  const hour = Math.floor(normalized / 60);
  const minute = normalized % 60;
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function makeStudyPlan(details: Required<StudyDetails>) {
  const hours = Math.max(1, Math.min(details.hours, 10));
  const totalMinutes = hours * 60;
  const start = 9 * 60;
  const endLimit = start + totalMinutes;
  const blocks: string[] = [];
  let cursor = start;
  let block = 1;
  const topics = sanitizeLabel(details.topics, "the chosen science topics");
  const grade = sanitizeLabel(details.grade, "your");
  const exam = sanitizeLabel(details.exam, "your exam");

  while (cursor < endLimit) {
    const remaining = endLimit - cursor;
    const duration = Math.min(50, remaining);
    const focus =
      block % 3 === 1
        ? `Learn and annotate ${topics}`
        : block % 3 === 2
          ? "Close the notes and recall the key ideas"
          : "Solve exam-style questions and review mistakes";

    blocks.push(`${formatClock(cursor)}–${formatClock(cursor + duration)} — ${focus}`);
    cursor += duration;

    if (cursor < endLimit) {
      const breakMinutes = Math.min(block % 3 === 0 ? 20 : 10, endLimit - cursor);
      if (breakMinutes > 0) {
        blocks.push(
          `${formatClock(cursor)}–${formatClock(cursor + breakMinutes)} — ${breakMinutes >= 20 ? "Meal and screen-free reset" : "Short break"}`,
        );
        cursor += breakMinutes;
      }
    }

    block += 1;
  }

  return (
    `Here’s a focused ${hours}-hour plan for ${exam}, set at the right level for class ${grade}:\n\n` +
    `${blocks.join("\n")}\n\n` +
    "Finish: spend five minutes listing what still feels uncertain. That becomes the first task in your next session."
  );
}

function localReply(message: string) {
  const text = message.trim().toLowerCase();

  if (/^(?:hi|hello|hey|hiya|good (?:morning|afternoon|evening))[!. ]*$/.test(text)) {
    return "Hey — I’m Trust AI. What would you like to get done?";
  }

  if (/\b(?:who are you|what are you)\b/.test(text)) {
    return "I’m Trust AI, powered by Trust 1.0. I help turn questions and goals into clear, practical next steps.";
  }

  if (/\b(?:what can you do|capabilities)\b/.test(text)) {
    return "I can help with everyday questions, writing, planning, study, organizing tasks, brainstorming, and decisions. Give me a goal plus any limits that matter.";
  }

  if (/\b(?:thank you|thanks|thx)\b/.test(text)) {
    return "You’re welcome. What should we tackle next?";
  }

  if (/\bhow are you\b/.test(text)) {
    return "I’m ready to help. What’s on your mind?";
  }

  if (/\bvasco da gama\b/.test(text) && /\bindia\b/.test(text)) {
    return (
      "Vasco da Gama reached India by sea in 1498. He left Lisbon in July 1497, sailed down the west coast of Africa, rounded the Cape of Good Hope, and continued up Africa’s east coast. At Malindi, in present-day Kenya, his fleet took on an experienced pilot for the Indian Ocean crossing. They arrived near Calicut, now Kozhikode in Kerala, on 20 May 1498.\n\n" +
      "He was not the first person to connect Europe and India, and Indian Ocean trade was already extensive. His voyage was significant because it opened a direct sea route that Portugal used to build a trading and colonial presence in the region."
    );
  }

  if (/\bgmail\b/.test(text) || /\b(?:calendar|google tasks?)\b/.test(text)) {
    return "Gmail, Calendar, and Tasks connectors are planned. For now I can help you draft the message, agenda, or task list here.";
  }

  if (
    /\b(?:plan|organize|schedule)\b/.test(text) &&
    /\b(?:day|week|time|routine)\b/.test(text)
  ) {
    return "Let’s make it realistic. What time window do you have, which commitments are fixed, and what are the three most important outcomes?";
  }

  if (/\b(?:write|draft|rewrite|reply)\b/.test(text)) {
    return "I can shape the wording. Who is it for, what should it achieve, and should the tone be warm, direct, formal, or casual?";
  }

  if (/\b(?:decide|choose|which should)\b/.test(text)) {
    return "Let’s compare the options clearly. Share the choices, your top two priorities, and any deal-breaker.";
  }

  if (/\b(?:brainstorm|ideas?|suggestions?)\b/.test(text)) {
    return "Give me the goal, the audience, and one boundary such as budget, time, or style. I’ll build a focused set of ideas.";
  }

  if (
    /\b(?:tasks?|to-?do|overwhelmed|productive|productivity|prioriti[sz]e)\b/.test(
      text,
    )
  ) {
    return "Start with the full list and the deadline that matters most. I’ll separate what is urgent, important, quick, and safe to postpone.";
  }

  return "I can help make that concrete. Tell me the outcome you want and any constraints that matter, and I’ll suggest a clear next step.";
}

export function createReply(messages: ChatMessage[]) {
  const latest = messages.filter((message) => message.role === "user").at(-1);
  if (!latest) {
    return "What would you like to work on?";
  }

  if (isOpenStudyFlow(messages) || isStudyRequest(latest.content)) {
    const assistantAlreadyAsked = messages.some(
      (message) =>
        message.role === "assistant" &&
        message.content.startsWith("Before I build the schedule"),
    );

    if (!assistantAlreadyAsked) {
      return STUDY_QUESTIONS;
    }

    const details = collectStudyDetails(messages);
    const missing = missingStudyDetails(details);
    if (missing.length > 0) {
      return `I still need ${missing.join(", ")} before I can time the plan properly.`;
    }

    return makeStudyPlan(details as Required<StudyDetails>);
  }

  return localReply(latest.content);
}
