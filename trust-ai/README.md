# Trust AI · Trust 1.0

A dark, local-first chat experience built with Next.js App Router, TypeScript,
and Tailwind CSS. Trust AI is an all-rounder for everyday questions, writing,
planning, study, organizing work, brainstorming, and decisions.

Chats and settings, including voice, stay in the browser. Click sounds and
spoken replies can be turned off in Settings. The sidebar lists Trust AI
agents for chat, study, writing, planning, decisions, ideas, tasks, search,
and the planned Gmail, Calendar, and Google Tasks connectors.

## Runtime design

- Everyday conversation is deterministic and local. It does not need a model
  key and does not send chat messages to Gemini.
- Each message is classified into a category such as greeting, study plan,
  writing, question, history, or current events.
- PyTorch is the long-term brain. Known local intents stay on that path.
  If PyTorch does not know the answer, LangSearch retrieves sources and the
  reply includes those links.
- LangSearch reads `GOOGLE_SEARCH_API` or `LANGSEARCH_API_KEY` on the server.
- Gemini is restricted to Gmail, Google Calendar, and Google Tasks.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Google credentials are optional for local chat. Keep all values in
`.env.local` or the Vercel environment; never commit them.

## Checks

```bash
npm test
npm run lint
npm run build
```
