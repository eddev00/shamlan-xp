// functions/api/contact.ts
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
  const { API_SHARED_SECRET, ALLOWED_ORIGINS } = env;
  const allowed = (ALLOWED_ORIGINS ?? "*")
    .split(",")
    .map(o => o.trim())
    .filter(Boolean);

  // CORS check and headers
  const origin = request.headers.get("Origin");
  const host = request.headers.get("Host");
  const sameHostOrigins = host
    ? [`https://${host}`, `http://${host}`]
    : [];
  const isAllowedOrigin =
    !allowed.length ||
    !origin ||
    allowed.includes("*") ||
    allowed.includes(origin) ||
    sameHostOrigins.includes(origin);

  const corsHeaders: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (isAllowedOrigin) {
    corsHeaders["Access-Control-Allow-Origin"] = origin || "*";
  } else {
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

  try {
    const body = await request.json().catch(() => null);
    const { from, subject, message, to } = body ?? {};

    // Validate required fields
    if (!from || !subject || !message || !to) {
      return new Response(
        JSON.stringify({
          error: "Missing required fields: from, subject, message, and to are required",
        }),
        {
          status: 400,
          headers: corsHeaders,
        }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(from) || !emailRegex.test(to)) {
      return new Response(JSON.stringify({ error: "Invalid email format" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // TODO: Implement email sending logic here
    // You can use services like:
    // - Resend (https://resend.com) - works with Cloudflare Workers
    // - SendGrid
    // - AWS SES
    // - Cloudflare Email Workers (if available)
    //
    // Example with Resend:
    // const resend = new Resend(env.RESEND_API_KEY);
    // await resend.emails.send({
    //   from: from,
    //   to: to,
    //   subject: subject,
    //   text: message,
    // });

    // For now, just return success
    // In production, you should implement actual email sending

    return new Response(
      JSON.stringify({
        success: true,
        message: "Contact form submitted successfully",
      }),
      {
        headers: corsHeaders,
      }
    );
  } catch (err) {
    const message =
      err && typeof err === "object" && "message" in err
        ? (err as Error).message
        : String(err);
    return new Response(JSON.stringify({ error: message || "Unexpected error" }), {
      status: 500,
      headers: corsHeaders,
    });
  }
};
