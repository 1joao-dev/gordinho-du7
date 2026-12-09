module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const setupSecret = process.env.SETUP_SECRET;
  const authorization = req.headers.authorization || "";

  if (!setupSecret || authorization !== `Bearer ${setupSecret}`) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

  if (!token || !webhookSecret || !host) {
    return res.status(503).json({
      ok: false,
      error: "Configure TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET and deploy the project first"
    });
  }

  if (!/^[A-Za-z0-9_-]{1,256}$/.test(webhookSecret)) {
    return res.status(400).json({ ok: false, error: "TELEGRAM_WEBHOOK_SECRET has an invalid format" });
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: `https://${host}/api/telegram`,
        secret_token: webhookSecret,
        allowed_updates: ["message", "callback_query"]
      })
    });

    const result = await response.json();
    if (!response.ok || !result.ok) {
      return res.status(502).json({ ok: false, error: result.description || "Telegram rejected the webhook" });
    }

    return res.status(200).json({ ok: true, webhook: "configured" });
  } catch (error) {
    console.error("Webhook setup failed:", error.message);
    return res.status(500).json({ ok: false, error: "Could not configure webhook" });
  }
};
