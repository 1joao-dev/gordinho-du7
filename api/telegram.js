const TELEGRAM_API = "https://api.telegram.org";

async function telegramRequest(method, payload) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not configured");

  const response = await fetch(`${TELEGRAM_API}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.description || `Telegram API error: ${response.status}`);
  }

  return data.result;
}

async function sendMessage(chatId, text, replyMarkup) {
  const payload = { chat_id: chatId, text };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return telegramRequest("sendMessage", payload);
}

async function answerCallbackQuery(callbackQueryId, text) {
  return telegramRequest("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text
  });
}

async function handleMessage(message) {
  const chatId = message.chat && message.chat.id;
  const text = (message.text || "").trim();
  if (!chatId || !text) return;

  if (text === "/start" || text === "/menu") {
    return sendMessage(
      chatId,
      "Olá! 👋\nVocê está na loja oficial GORDINHO DU7.\n\nEscolha uma opção abaixo:",
      {
        inline_keyboard: [
          [{ text: "🛍 Ver produtos", callback_data: "catalog" }],
          [{ text: "💬 Falar com suporte", callback_data: "support" }]
        ]
      }
    );
  }

  if (text === "/catalog" || text === "/produtos") {
    return sendMessage(
      chatId,
      "🛍 Nosso catálogo está sendo organizado. Em breve você poderá escolher seus produtos digitais por aqui!"
    );
  }

  if (text === "/help" || text === "/ajuda") {
    return sendMessage(
      chatId,
      "Comandos disponíveis:\n/start — abrir o menu\n/catalog — ver produtos\n/help — ajuda"
    );
  }

  return sendMessage(chatId, "Use /menu para ver as opções da loja. 😊");
}

async function handleCallback(callbackQuery) {
  const chatId = callbackQuery.message && callbackQuery.message.chat.id;
  const data = callbackQuery.data;

  await answerCallbackQuery(callbackQuery.id, "Só um instante...");

  if (!chatId) return;

  if (data === "catalog") {
    return sendMessage(
      chatId,
      "🛍 Nosso catálogo está sendo organizado. Em breve os produtos, preços e arquivos estarão disponíveis aqui."
    );
  }

  if (data === "support") {
    const username = (process.env.TELEGRAM_SUPPORT_USERNAME || "").replace(/^@/, "").trim();
    if (username) {
      return sendMessage(chatId, "💬 Toque no botão abaixo para falar com nosso suporte.", {
        inline_keyboard: [[{ text: "Abrir suporte", url: `https://t.me/${username}` }]]
      });
    }
    return sendMessage(chatId, "💬 Nosso canal de suporte será divulgado em breve.");
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const receivedSecret = req.headers["x-telegram-bot-api-secret-token"];

  if (!expectedSecret) {
    return res.status(503).json({ ok: false, error: "Webhook secret is not configured" });
  }

  if (receivedSecret !== expectedSecret) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }

  try {
    const update = typeof req.body === "string" ? JSON.parse(req.body) : req.body;

    if (update && update.message) await handleMessage(update.message);
    if (update && update.callback_query) await handleCallback(update.callback_query);

    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Telegram webhook failed:", error.message);
    return res.status(500).json({ ok: false, error: "Could not process Telegram update" });
  }
};
