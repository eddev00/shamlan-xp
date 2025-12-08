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

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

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
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing VITE_OPENAI_API_KEY environment variable.");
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

  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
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
      `AI request failed (${response.status}): ${errorText.slice(0, 200)}`
    );
  }

  const json = await response.json();
  const content: string | undefined =
    json?.choices?.[0]?.message?.content?.trim();

  if (!content) {
    throw new Error("AI responded without content.");
  }

  return content;
}

