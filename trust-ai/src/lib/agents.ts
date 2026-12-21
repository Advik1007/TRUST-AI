export type TrustAgent = {
  id: string;
  name: string;
  summary: string;
  prompt: string;
  planned?: boolean;
};

export const TRUST_AGENTS: TrustAgent[] = [
  {
    id: "chat",
    name: "Chat",
    summary: "Everyday questions and next steps",
    prompt: "Help me think through what I should do next.",
  },
  {
    id: "study",
    name: "Study",
    summary: "Plans, homework, and revision",
    prompt: "I want to study science all day. Make a plan.",
  },
  {
    id: "writing",
    name: "Writing",
    summary: "Drafts, rewrites, and replies",
    prompt: "Help me write a clear message.",
  },
  {
    id: "planning",
    name: "Planning",
    summary: "Days, weeks, and routines",
    prompt: "Help me plan my day.",
  },
  {
    id: "decisions",
    name: "Decisions",
    summary: "Compare options clearly",
    prompt: "Help me decide between two options.",
  },
  {
    id: "ideas",
    name: "Ideas",
    summary: "Brainstorm focused suggestions",
    prompt: "Brainstorm ideas for a small project.",
  },
  {
    id: "tasks",
    name: "Tasks",
    summary: "Sort work by urgency",
    prompt: "Help me prioritize my tasks.",
  },
  {
    id: "search",
    name: "Search",
    summary: "Look up facts with sources",
    prompt: "Explain Vasco da Gama and how he came to India.",
  },
  {
    id: "gmail",
    name: "Gmail",
    summary: "Draft mail here for now",
    prompt: "Help me draft a Gmail message.",
    planned: true,
  },
  {
    id: "calendar",
    name: "Calendar",
    summary: "Plan meetings and agendas",
    prompt: "Help me plan a calendar meeting.",
    planned: true,
  },
  {
    id: "google-tasks",
    name: "Google Tasks",
    summary: "Turn goals into a task list",
    prompt: "Help me make a Google Tasks list.",
    planned: true,
  },
];
