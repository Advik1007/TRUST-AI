# Trust AI · Trust 1.0

A dark, local-first chat experience built with Next.js App Router, TypeScript,
and Tailwind CSS. Trust AI is an all-rounder for everyday questions, writing,
planning, study, organizing work, brainstorming, and decisions.

## Runtime design

- Everyday conversation is deterministic and local. It does not need a model
  key and does not send chat messages to Gemini.
- General knowledge questions use LangSearch retrieval and return source links.
  The server reads its LangSearch token from `GOOGLE_SEARCH_API`.
- A PyTorch system is the planned long-term brain. It stays out of the reply
  path until it can hold a natural conversation and pass response evaluations.
- Gemini is restricted to Google Search, Gmail, Google Calendar, and Google
  Tasks integrations.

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
