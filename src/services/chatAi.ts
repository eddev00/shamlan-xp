import { aiConfig, type AiRuntimeConfig } from "../config/aiConfig";

export type ChatHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

type GetAiReplyArgs = {
  userMessage: string;
  history: ChatHistoryItem[];
  signal?: AbortSignal;
  configOverride?: Partial<Pick<AiRuntimeConfig, "systemPrompt" | "knowledgeBase" | "temperature" | "model" | "maxHistory" | "requestTimeoutMs">>;
};

// Prefer env override; else relative to same origin (works on Vercel and prod)
// For local dev via Vite+Express, set VITE_CHAT_API_URL=http://localhost:8787/api/chat
const CHAT_API_URL = import.meta.env.VITE_CHAT_API_URL || "/api/chat";

const buildSystemMessage = (config: AiRuntimeConfig) => {
  const prompt = config.systemPrompt?.trim() ?? "";
  const knowledge = config.knowledgeBase?.trim() ?? "";
  const parts = [prompt];
  if (knowledge) {
    parts.push(`Knowledge Base:\n${knowledge}`);
  }
  return parts.join("\n\n").trim();
};

export async function getAiReply({
  userMessage,
  history,
  signal,
  configOverride,
}: GetAiReplyArgs): Promise<string> {
  const config: AiRuntimeConfig = { ...aiConfig, ...configOverride };
  if (!CHAT_API_URL) {
    throw new Error("Missing chat API URL configuration.");
  }

  const trimmedHistory =
    typeof config.maxHistory === "number" && config.maxHistory > 0
      ? history.slice(-config.maxHistory)
      : history;

  const messages = [
    { role: "system", content: buildSystemMessage(config) },
    ...trimmedHistory,
    { role: "user", content: userMessage },
  ];

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    config.requestTimeoutMs ?? 15000
  );

  // Merge optional upstream signal
  if (signal) {
    signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  const response = await fetch(CHAT_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: config.model,
      temperature: config.temperature ?? 0.35,
      messages,
    }),
    signal: controller.signal,
  });

  clearTimeout(timeout);

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(
      `Chat service failed (${response.status}): ${errorText.slice(0, 200)}`
    );
  }

  const json = await response.json();
  const content: string | undefined = json?.reply?.trim();

  if (!content) {
    throw new Error("Chat service responded without content.");
  }

  return content;
}

