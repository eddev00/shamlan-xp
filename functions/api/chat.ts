export const onRequestPost = async ({ request, env }) => {
  const apiKey = env.OPENAI_API_KEY;
  const sharedSecret = env.API_SHARED_SECRET;
  const allowedOrigins =
    env.ALLOWED_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean) ?? [];

  // Basic CORS allowlist (optional)
  const origin = request.headers.get("Origin") || "";
  const corsHeaders =
    allowedOrigins.length === 0 || allowedOrigins.includes(origin)
      ? {
          "Access-Control-Allow-Origin": origin || "*",
          "Access-Control-Allow-Headers": "Content-Type, x-api-key",
          Vary: "Origin",
        }
      : null;

  if (!apiKey) {
    return new Response("Missing OPENAI_API_KEY", {
      status: 500,
      headers: corsHeaders ?? undefined,
    });
  }

  try {
    const { messages, model = "gpt-4o-mini", temperature = 0.35 } = await request.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response("messages must be a non-empty array", {
        status: 400,
        headers: corsHeaders ?? undefined,
      });
    }

    if (sharedSecret) {
      const token = request.headers.get("x-api-key");
      if (token !== sharedSecret) {
        return new Response("Unauthorized", {
          status: 401,
          headers: corsHeaders ?? undefined,
        });
      }
    }

    if (corsHeaders === null) {
      return new Response("Origin not allowed by CORS", { status: 403 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, temperature, messages }),
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));

    if (!res.ok) {
      const text = await res.text();
      return new Response(text || "OpenAI error", {
        status: res.status,
        headers: corsHeaders ?? undefined,
      });
    }

    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return new Response("OpenAI responded without content", {
        status: 502,
        headers: corsHeaders ?? undefined,
      });
    }

    return new Response(JSON.stringify({ reply: content }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...(corsHeaders ?? {}),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(message || "Unexpected error", {
      status: 500,
      headers: corsHeaders ?? undefined,
    });
  }
};

export const onRequestOptions = async ({ request }) => {
  const origin = request.headers.get("Origin") || "*";
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, x-api-key",
      Vary: "Origin",
    },
  });
};

