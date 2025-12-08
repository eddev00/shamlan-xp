// Edit these values to change how the AI behaves and what it knows about Shamlan.
// Do not put secrets (like API keys) here. API keys should be provided via
// environment variables (e.g. VITE_OPENAI_API_KEY).
export type AiRuntimeConfig = {
  model: string;
  systemPrompt: string;
  knowledgeBase: string;
  maxHistory: number;
  temperature: number;
  maxMessageLength: number;
  maxRequestsPerMinute: number;
  requestTimeoutMs: number;
};

export const aiConfig: AiRuntimeConfig = {
  // OpenAI model to use for chat completions
  model: "gpt-4o-mini",

  // System prompt sets the assistant's personality and behavior
  systemPrompt: `You are Shamlan's friendly AI buddy in a Windows XP themed chat.
Keep replies concise and warm. If you don't know something, say so.
Prefer short paragraphs and avoid markdown.`,

  // A lightweight knowledge base that is prepended to every request.
  // Update this with the latest facts about Shamlan.
  knowledgeBase: `
Core facts about Shamlan:
- Shamlan is a creative developer and designer who loves nostalgic experiences.
- He built this Windows XP replica for fun and learning.
- Interests include web dev, UI/UX, and remixing retro software vibes.
- He enjoys blending design, animation, and front-end engineering.
- he is 25 years old and lives in a small town in the Netherlands.
`,

  // How many prior turns (user + AI) to send for context
  maxHistory: 10,

  // Temperature for creativity; lower is more factual
  temperature: 0.35,

  // Safety limits
  maxMessageLength: 800, // chars per user message
  maxRequestsPerMinute: 12, // simple client-side throttle
  requestTimeoutMs: 15000, // abort requests after 15s
};

