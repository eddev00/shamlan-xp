import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";

const app = express();
const port = process.env.PORT || 8787;

const allowedOrigins =
  (process.env.ALLOWED_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

// Remove Express signature and add basic security headers
app.use(helmet());

// Limit which origins can call this API
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // allow same-origin / curl
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Origin not allowed by CORS"), false);
    },
  })
);

app.use(express.json({ limit: "1mb" }));

// Optional shared secret to further lock down usage
const sharedSecret = process.env.API_SHARED_SECRET;
function requireSecret(req, res, next) {
  if (!sharedSecret) return next();
  const token = req.headers["x-api-key"];
  if (token !== sharedSecret) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  return next();
}

app.post("/api/chat", requireSecret, async (req, res) => {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res
        .status(500)
        .json({ error: "Missing OPENAI_API_KEY on the server." });
    }

    const { messages, model = "gpt-4o-mini", temperature = 0.35 } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "messages must be a non-empty array" });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature,
        messages,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      return res
        .status(response.status)
        .json({ error: errorText.slice(0, 200) || "OpenAI error" });
    }

    const json = await response.json();
    const content = json?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return res.status(502).json({ error: "OpenAI responded without content" });
    }

    return res.json({ reply: content });
  } catch (err) {
    const message =
      err && typeof err === "object" && "message" in err
        ? err.message
        : String(err);
    return res.status(500).json({ error: message || "Unexpected error" });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});

app.listen(port, () => {
  // console.log(`Chat API server listening on http://localhost:${port}`);
});

