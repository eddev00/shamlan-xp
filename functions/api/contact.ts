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

  try {
    const { from, subject, message, to } = req.body || {};

    // Validate required fields
    if (!from || !subject || !message || !to) {
      return res.status(400).json({ 
        error: "Missing required fields: from, subject, message, and to are required" 
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(from) || !emailRegex.test(to)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    // TODO: Implement email sending logic here
    // You can use services like:
    // - Resend (https://resend.com) - recommended for Vercel
    // - SendGrid
    // - AWS SES
    // 
    // Example with Resend:
    // const resend = new Resend(process.env.RESEND_API_KEY);
    // await resend.emails.send({
    //   from: from,
    //   to: to,
    //   subject: subject,
    //   text: message,
    // });

    // For now, just return success
    // In production, you should implement actual email sending

    return res.json({ 
      success: true, 
      message: "Contact form submitted successfully" 
    });
  } catch (err) {
    const message =
      err && typeof err === "object" && "message" in err
        ? (err as Error).message
        : String(err);
    return res.status(500).json({ error: message || "Unexpected error" });
  }
}



