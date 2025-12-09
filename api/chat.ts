import type { VercelRequest, VercelResponse } from "@vercel/node";

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const sharedSecret = process.env.API_SHARED_SECRET;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const origin = req.headers.origin || "";
  const host = req.headers.host || "";
  const sameHostOrigins = host
    ? [`https://${host}`, `http://${host}`]
    : [];
  const isAllowedOrigin =
    !allowedOrigins.length ||
    !origin ||
    allowedOrigins.includes(origin) ||
    sameHostOrigins.includes(origin);

  if (!isAllowedOrigin) {
    return res.status(403).json({ error: "Origin not allowed" });
  }

  if (sharedSecret) {
    const token = req.headers["x-api-key"];
    if (token !== sharedSecret) {
      return res.status(401).json({ error: "Unauthorized" });
    }
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Missing OPENAI_API_KEY" });
  }

  const { messages, model = "gpt-4o-mini", temperature = 0.35 } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages must be a non-empty array" });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, temperature, messages }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!upstream.ok) {
      const errorText = await upstream.text().catch(() => "Unknown error");
      return res
        .status(upstream.status)
        .json({ error: errorText.slice(0, 200) || "OpenAI error" });
    }

    const json = await upstream.json();
    const content = json?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return res.status(502).json({ error: "OpenAI responded without content" });
    }

    return res.json({ reply: content });
  } catch (err) {
    const message =
      err && typeof err === "object" && "message" in err
        ? (err as Error).message
        : String(err);
    return res.status(500).json({ error: message || "Unexpected error" });
  } finally {
    clearTimeout(timeout);
  }
}

