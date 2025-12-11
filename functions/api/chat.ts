// functions/api/chat.ts
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PagesFunction = (args: { request: Request; env: any }) => Promise<Response>;

export const onRequestOptions: PagesFunction = async ({ request, env }) => {
  const { ALLOWED_ORIGINS } = env;
  const allowed = (ALLOWED_ORIGINS ?? "*")
    .split(",")
    .map(o => o.trim())
    .filter(Boolean);
  
  const origin = request.headers.get("Origin");
  const corsHeaders: Record<string, string> = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-api-key",
    "Access-Control-Max-Age": "86400",
  };
  
  if (allowed.includes("*") || (origin && allowed.includes(origin))) {
    corsHeaders["Access-Control-Allow-Origin"] = origin || "*";
  }
  
  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  });
};

export const onRequestPost: PagesFunction = async ({ request, env }) => {
    const { OPENAI_API_KEY, API_SHARED_SECRET, ALLOWED_ORIGINS } = env;
    const allowed = (ALLOWED_ORIGINS ?? "*")
      .split(",")
      .map(o => o.trim())
      .filter(Boolean);
  
    // CORS check and headers
    const origin = request.headers.get("Origin");
    const corsHeaders: Record<string, string> = {
      "Content-Type": "application/json",
    };
    
    if (allowed.includes("*") || (origin && allowed.includes(origin))) {
      corsHeaders["Access-Control-Allow-Origin"] = origin || "*";
    } else if (origin) {
      return new Response(JSON.stringify({ error: "Origin not allowed" }), { 
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }
  
    // Secret check
    if (API_SHARED_SECRET) {
      const token = request.headers.get("x-api-key");
      if (token !== API_SHARED_SECRET) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { 
          status: 401,
          headers: corsHeaders,
        });
      }
    }
  
    const body = await request.json().catch(() => null);
    const { messages, model = "gpt-4o-mini", temperature = 0.35 } = body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "messages must be a non-empty array" }), {
        status: 400,
        headers: corsHeaders,
      });
    }
  
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
  
    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({ model, temperature, messages }),
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));
  
    if (!resp.ok) {
      const txt = await resp.text().catch(() => "Unknown error");
      return new Response(JSON.stringify({ error: txt.slice(0, 200) || "OpenAI error" }), {
        status: resp.status,
        headers: corsHeaders,
      });
    }
  
    const json = await resp.json();
    const content = json?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      return new Response(JSON.stringify({ error: "OpenAI responded without content" }), {
        status: 502,
        headers: corsHeaders,
      });
    }
  
    return new Response(JSON.stringify({ reply: content }), {
      headers: corsHeaders,
    });
  };