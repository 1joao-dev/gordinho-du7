const TELEGRAM_API = "https://api.telegram.org";
const WELCOME_BANNER_URL = "https://gcdn.picsart.com/picsart-mcp/6339ffc4-f86e-44e3-a3fc-dbae16d18b90.jpeg";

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
  const payload = { chat_id: chatId, text, parse_mode: "HTML" };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return telegramRequest("sendMessage", payload);
}

async function sendPhoto(chatId, photo, caption, replyMarkup) {
  const payload = {
    chat_id: chatId,
    photo,
    caption,
    parse_mode: "HTML"
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return telegramRequest("sendPhoto", payload);
}

async function answerCallbackQuery(callbackQueryId, text) {
  return telegramRequest("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text
  });
}

function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: "🛍 Ver produtos", callback_data: "catalog" },
        { text: "🔥 Promoções", callback_data: "promotions" }
      ],
      [
        { text: "💬 Suporte", callback_data: "support" },
        { text: "📢 Canal oficial", callback_data: "channel" }
      ]
    ]
  };
}

async function sendWelcome(chatId) {
  return sendPhoto(
    chatId,
    WELCOME_BANNER_URL,
    "<b>Bem-vindo(a) à loja oficial GORDINHO DU7!</b>\n\n🛍 Produtos digitais variados.\n⚡ Compra simples e entrega pelo próprio Telegram.\n\n<b>Escolha uma opção abaixo:</b>",
    mainMenuKeyboard()
  );
}

async function handleMessage(message) {
  const chatId = message.chat && message.chat.id;
  const text = (message.text || "").trim();
  if (!chatId || !text) return;

  if (text === "/start" || text === "/menu") {
    return sendWelcome(chatId);
  }

  if (text === "/catalog" || text === "/produtos") {
    return sendMessage(
      chatId,
      "🛍 <b>Catálogo GORDINHO DU7</b>\n\nEstamos preparando as categorias e os produtos. Em breve você poderá ver preços, escolher e comprar por aqui.",
      {
        inline_keyboard: [
          [{ text: "⬅️ Voltar ao menu", callback_data: "menu" }]
        ]
      }
    );
  }

  if (text === "/help" || text === "/ajuda") {
    return sendMessage(
      chatId,
      "🤝 <b>Ajuda GORDINHO DU7</b>\n/start — abrir a loja\n/catalog — ver produtos\n/help — ajuda",
      {
        inline_keyboard: [
          [{ text: "⬅️ Voltar ao menu", callback_data: "menu" }]
        ]
      }
    );
  }

  return sendMessage(chatId, "Use /menu para ver as opções da loja. 😊");
}

async function handleCallback(callbackQuery) {
  const chatId = callbackQuery.message && callbackQuery.message.chat.id;
  const data = callbackQuery.data;

  await answerCallbackQuery(callbackQuery.id, "Só um instante...");
  if (!chatId) return;

  if (data === "menu") {
    return sendWelcome(chatId);
  }

  if (data === "catalog") {
    return sendMessage(
      chatId,
      "🛍 <b>Nosso catálogo está sendo preparado!</b>\n\nEm breve você poderá escolher seus produtos digitais, conferir os preços e comprar diretamente pelo bot.",
      {
        inline_keyboard: [
          [{ text: "⬅️ Voltar ao menu", callback_data: "menu" }]
        ]
      }
    );
  }

  if (data === "promotions") {
    return sendMessage(
      chatId,
      "🔥 <b>Ofertas GORDINHO DU7</b>\n\nEstamos preparando as primeiras ofertas. Volte em breve para conferir as novidades!",
      {
        inline_keyboard: [
          [{ text: "⬅️ Voltar ao menu", callback_data: "menu" }]
        ]
      }
    );
  }

  if (data === "support") {
    const username = (process.env.TELEGRAM_SUPPORT_USERNAME || "").replace(/^@/, "").trim();
    if (username) {
      return sendMessage(chatId, "💬 <b>Suporte GORDINHO DU7</b>\nToque no botão abaixo para falar com nossa equipe.", {
        inline_keyboard: [
          [{ text: "Falar com suporte", url: `https://t.me/${username}` }],
          [{ text: "⬅️ Voltar ao menu", callback_data: "menu" }]
        ]
      });
    }
    return sendMessage(chatId, "💬 <b>Suporte GORDINHO DU7</b>\nNosso atendimento será divulgado em breve.", {
      inline_keyboard: [
        [{ text: "⬅️ Voltar ao menu", callback_data: "menu" }]
      ]
    });
  }

  if (data === "channel") {
    const username = (process.env.TELEGRAM_CHANNEL_USERNAME || "").replace(/^@/, "").trim();
    if (username) {
      return sendMessage(chatId, "📢 <b>Canal oficial GORDINHO DU7</b>\nEntre no canal para acompanhar novidades e ofertas.", {
        inline_keyboard: [
          [{ text: "Entrar no canal", url: `https://t.me/${username}` }],
          [{ text: "⬅️ Voltar ao menu", callback_data: "menu" }]
        ]
      });
    }
    return sendMessage(chatId, "📢 <b>Canal oficial em preparação</b>\nEm breve vamos divulgar o link do nosso canal por aqui.", {
      inline_keyboard: [
        [{ text: "⬅️ Voltar ao menu", callback_data: "menu" }]
      ]
    });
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
