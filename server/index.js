import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import nodemailer from "nodemailer";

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

// Configure email transporter
// Uses a dedicated Gmail account for the app (configured via env vars)
// This keeps your personal Gmail credentials safe
const createEmailTransporter = () => {
  // Check if email credentials are configured
  const emailUser = process.env.EMAIL_USER; // Dedicated app Gmail (e.g., yourapp@gmail.com)
  const emailPassword = process.env.EMAIL_PASSWORD; // Gmail App Password (not your regular password)
  const emailHost = process.env.EMAIL_HOST || "smtp.gmail.com";
  const emailPort = parseInt(process.env.EMAIL_PORT || "587", 10);
  const emailSecure = process.env.EMAIL_SECURE === "true";

  if (!emailUser || !emailPassword) {
    console.warn("⚠️  Email credentials not configured. Set EMAIL_USER and EMAIL_PASSWORD in .env");
    return null;
  }

  return nodemailer.createTransport({
    host: emailHost,
    port: emailPort,
    secure: emailSecure, // true for 465, false for other ports
    auth: {
      user: emailUser,
      pass: emailPassword,
    },
  });
};

// Contact form endpoint - public, no auth required
app.post("/api/contact", async (req, res) => {
  try {
    const { from, subject, message, to } = req.body;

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

    // Create email transporter
    const transporter = createEmailTransporter();
    
    if (!transporter) {
      console.error("Email transporter not configured");
      return res.status(500).json({ 
        error: "Email service not configured. Please contact the administrator." 
      });
    }

    // Send email using dedicated Gmail account
    // All form details go in the body, keeping the app Gmail credentials safe
    const mailOptions = {
      from: `"Contact Form" <${process.env.EMAIL_USER}>`, // Dedicated app Gmail account
      to: to, // Recipient email from Sanity config
      subject: subject, // User's subject as the email subject
      text: `New Contact Form Submission\n\nFrom: ${from}\nSubject: ${subject}\n\nMessage:\n${message}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #333; border-bottom: 2px solid #4CAF50; padding-bottom: 10px;">New Contact Form Submission</h2>
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong style="color: #555;">From:</strong> <a href="mailto:${from}" style="color: #4CAF50; text-decoration: none;">${from}</a></p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Subject:</strong> ${subject}</p>
          </div>
          <div style="background-color: #ffffff; padding: 20px; border-left: 4px solid #4CAF50; margin: 20px 0;">
            <h3 style="color: #333; margin-top: 0;">Message:</h3>
            <p style="white-space: pre-wrap; margin: 0; line-height: 1.6; color: #333;">${message.replace(/\n/g, '<br>')}</p>
          </div>
          <p style="color: #999; font-size: 12px; margin-top: 30px; border-top: 1px solid #eee; padding-top: 15px;">
            This email was sent from your contact form. Reply directly to <a href="mailto:${from}" style="color: #4CAF50;">${from}</a> to respond.
          </p>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    
    // Success logging
    console.log("\n✅ ========================================");
    console.log("✅ EMAIL SENT SUCCESSFULLY!");
    console.log("✅ ========================================");
    console.log("📧 Message ID:", info.messageId);
    console.log("📤 From (App Gmail):", process.env.EMAIL_USER);
    console.log("📥 To (Recipient):", to);
    console.log("👤 Form Sender:", from);
    console.log("📝 Subject:", subject);
    console.log("💬 Message Preview:", message.substring(0, 100) + (message.length > 100 ? "..." : ""));
    console.log("✅ ========================================\n");

    return res.json({ 
      success: true, 
      message: "Contact form submitted successfully" 
    });
  } catch (err) {
    // Error logging
    console.error("\n❌ ========================================");
    console.error("❌ EMAIL SEND FAILED!");
    console.error("❌ ========================================");
    console.error("Error details:", err);
    
    const message =
      err && typeof err === "object" && "message" in err
        ? err.message
        : String(err);
    
    // Provide more helpful error messages
    let errorMessage = message || "Unexpected error";
    if (message.includes("Invalid login")) {
      errorMessage = "Email authentication failed. Please check EMAIL_USER and EMAIL_PASSWORD.";
      console.error("💡 Tip: Make sure you're using a Gmail App Password, not your regular password.");
    } else if (message.includes("ECONNREFUSED")) {
      errorMessage = "Could not connect to email server. Please check EMAIL_HOST and EMAIL_PORT.";
      console.error("💡 Tip: Check your network connection and email server settings.");
    } else if (message.includes("EENVELOPE")) {
      errorMessage = "Invalid email address. Please check the recipient email.";
      console.error("💡 Tip: Verify the email address in Sanity CMS is correct.");
    }
    
    console.error("❌ ========================================\n");
    
    return res.status(500).json({ error: errorMessage });
  }
});

app.listen(port, () => {
  // console.log(`Chat API server listening on http://localhost:${port}`);
});

