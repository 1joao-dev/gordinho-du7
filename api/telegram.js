const TELEGRAM_API = "https://api.telegram.org";
const WELCOME_BANNER_URL = "https://gcdn.picsart.com/picsart-mcp/6339ffc4-f86e-44e3-a3fc-dbae16d18b90.jpeg";
const SPOTIFY_BANNER_URL = "https://gcdn.picsart.com/picsart-mcp/4f92fdcd-7814-4062-9900-ca9fc7b0ae2f.png";
const IPTV_FLOW_BANNER_URL = "https://gcdn.picsart.com/picsart-mcp/4d4c4d03-7889-4c99-86f4-883e4a62288e.png";
const IPTV_FLOW_PLANS = [
  { id: "daily", name: "Diário", price: "R$ 10,00" },
  { id: "weekly", name: "Semanal", price: "R$ 20,00" },
  { id: "monthly", name: "Mensal", price: "R$ 30,00" },
  { id: "three_months", name: "3 meses", price: "R$ 60,00" },
  { id: "lifetime", name: "Vitalício", price: "R$ 150,00" }
];
const CHANNEL_OFFERS = [
  {
    productId: "spotify",
    title: "Spotify Premium — 1 mês",
    price: "R$ 15,00",
    description: "🎧 Música sem anúncios, com opção de ouvir offline.",
    banner: SPOTIFY_BANNER_URL
  },
  {
    productId: "iptv_flow",
    title: "IPTV FLOW",
    description: "📺 Canais ao vivo, filmes e séries em diferentes planos.",
    banner: IPTV_FLOW_BANNER_URL
  }
];
const MEMBERSHIP_GATE_IMAGE_URL = "https://gordinho-du7.vercel.app/acesso_restrito_gordinho_du7.jpg";

const CATEGORIES = {
  streaming: {
    title: "📺 Streaming",
    description: "Assinaturas e acessos oficiais, sempre com autorização dos serviços."
  },
  iptv: {
    title: "📺 IPTV FLOW",
    description: "Conheça o IPTV FLOW e consulte planos e disponibilidade."
  },
  arts: {
    title: "🎨 Artes digitais",
    description: "Artes, banners, logos e materiais visuais personalizados."
  },
  bots: {
    title: "🤖 Bots e programação",
    description: "Criação, configuração e personalização de bots para Telegram."
  },
  other: {
    title: "📦 Outros produtos",
    description: "Novidades e outros produtos digitais serão adicionados aqui."
  }
};

const PRODUCTS = {
  streaming: [
    { id: "spotify", name: "Spotify", description: "Assinatura oficial de música." },
    { id: "netflix", name: "Netflix", description: "Assinatura oficial de filmes e séries." },
    { id: "prime_video", name: "Prime Video", description: "Assinatura oficial de filmes e séries." },
    { id: "disney_plus", name: "Disney+", description: "Assinatura oficial de filmes e séries." },
    { id: "globoplay", name: "Globoplay", description: "Assinatura oficial de conteúdos Globoplay." },
    { id: "youtube_premium", name: "YouTube Premium", description: "Assinatura oficial com recursos Premium do YouTube." }
  ],
  iptv: [
    { id: "iptv_flow", name: "IPTV FLOW", description: "Planos e disponibilidade sob consulta." }
  ],
  arts: [
    { id: "artes_bolha", name: "Artes bolha", description: "Artes digitais personalizadas com efeito bolha." }
  ]
};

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

function getChannelUsername() {
  return (process.env.TELEGRAM_CHANNEL_USERNAME || "GordinhoDU7").replace(/^@/, "").trim();
}

async function checkChannelMembership(userId) {
  const channel = getChannelUsername();
  if (!channel) throw new Error("TELEGRAM_CHANNEL_USERNAME is not configured");

  const member = await telegramRequest("getChatMember", {
    chat_id: `@${channel}`,
    user_id: userId
  });

  return member.status === "creator" ||
    member.status === "administrator" ||
    member.status === "member" ||
    (member.status === "restricted" && member.is_member === true);
}

function membershipKeyboard() {
  const channel = getChannelUsername();
  return {
    inline_keyboard: [
      [{ text: "📢 Entrar no canal oficial", url: `https://t.me/${channel}`, style: "danger" }],
      [{ text: "✅ Já entrei — verificar acesso", callback_data: "check_membership" }]
    ]
  };
}

async function sendMembershipGate(chatId, verificationError = false) {
  const caption = verificationError
    ? "⚠️ <b>Não consegui verificar sua inscrição agora.</b>\n\nTente novamente em alguns instantes. Se o problema continuar, avise o suporte."
    : "🔒 <b>ACESSO RESTRITO</b>\n\nEntre no canal oficial para liberar a loja.\n\nDepois toque em <b>Já entrei — verificar acesso</b>.";

  return sendPhoto(chatId, MEMBERSHIP_GATE_IMAGE_URL, caption, membershipKeyboard());
}

async function isUserAllowed(userId, chatId) {
  try {
    const isMember = await checkChannelMembership(userId);
    if (!isMember) {
      await sendMembershipGate(chatId);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Channel membership verification failed:", error.message);
    await sendMembershipGate(chatId, true);
    return false;
  }
}

async function configureTelegramMenu() {
  await telegramRequest("setMyCommands", {
    commands: [
      { command: "start", description: "Abrir a loja" },
      { command: "menu", description: "Mostrar o menu principal" },
      { command: "catalog", description: "Ver categorias e produtos" },
      { command: "promocoes", description: "Ver ofertas da loja" },
      { command: "suporte", description: "Falar com o suporte" },
      { command: "canal", description: "Abrir o canal oficial" },
      { command: "help", description: "Ajuda e informações" }
    ]
  });

  await telegramRequest("setChatMenuButton", {
    menu_button: { type: "commands" }
  });
}

function applyBrandButtonStyles(replyMarkup) {
  if (!replyMarkup || !Array.isArray(replyMarkup.inline_keyboard)) {
    return replyMarkup;
  }

  return {
    ...replyMarkup,
    inline_keyboard: replyMarkup.inline_keyboard.map(row =>
      row.map(button => ({ ...button, style: "danger" }))
    )
  };
}

async function sendMessage(chatId, text, replyMarkup) {
  const payload = { chat_id: chatId, text, parse_mode: "HTML" };
  if (replyMarkup) payload.reply_markup = applyBrandButtonStyles(replyMarkup);
  return telegramRequest("sendMessage", payload);
}

async function sendPhoto(chatId, photo, caption, replyMarkup) {
  const payload = { chat_id: chatId, photo, caption, parse_mode: "HTML" };
  if (replyMarkup) payload.reply_markup = applyBrandButtonStyles(replyMarkup);
  return telegramRequest("sendPhoto", payload);
}

async function answerCallbackQuery(callbackQueryId, text) {
  return telegramRequest("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text
  });
}

function navigationReplyKeyboard() {
  return {
    keyboard: [[
      { text: "🛍 Mini App da Loja", web_app: { url: "https://gordinho-du7.vercel.app/" } },
      { text: "📋 Menu" }
    ]],
    resize_keyboard: true,
    is_persistent: true,
    input_field_placeholder: "Escolha uma opção"
  };
}

function mainMenuKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "🛍 Abrir loja", web_app: { url: "https://gordinho-du7.vercel.app/" }, style: "danger" }],
      [
        { text: "🛍 Ver categorias", callback_data: "catalog", style: "danger" },
        { text: "🔥 Promoções", callback_data: "promotions" }
      ],
      [
        { text: "💬 Suporte", callback_data: "support" },
        { text: "📢 Canal oficial", callback_data: "channel" }
      ]
    ]
  };
}

function categoriesKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "📺 Streaming", callback_data: "category:streaming", style: "danger" }],
      [{ text: "📺 IPTV FLOW", callback_data: "category:iptv", style: "danger" }],
      [{ text: "🎨 Artes digitais", callback_data: "category:arts", style: "danger" }],
      [{ text: "🤖 Bots e programação", callback_data: "category:bots", style: "danger" }],
      [{ text: "📦 Outros produtos", callback_data: "category:other", style: "danger" }],
      [{ text: "⬅️ Voltar ao menu", callback_data: "menu" }]
    ]
  };
}

async function sendCategories(chatId) {
  return sendMessage(
    chatId,
    "🛍 <b>CATÁLOGO GORDINHO DU7</b>\n\nEscolha uma categoria para explorar:\n\n📺 Streaming\n📺 IPTV FLOW\n🎨 Artes digitais\n🤖 Bots e programação\n📦 Outros produtos\n\nNovos produtos serão adicionados por aqui!",
    categoriesKeyboard()
  );
}

function findProduct(productId) {
  for (const [categoryKey, products] of Object.entries(PRODUCTS)) {
    const product = products.find(item => item.id === productId);
    if (product) return { ...product, categoryKey };
  }
  return null;
}

function iptvFlowKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: "📅 Diário — R$ 10,00", callback_data: "iptv_plan:daily", style: "danger" },
        { text: "🗓 Semanal — R$ 20,00", callback_data: "iptv_plan:weekly", style: "danger" }
      ],
      [
        { text: "📆 Mensal — R$ 30,00", callback_data: "iptv_plan:monthly", style: "danger" },
        { text: "📆 3 meses — R$ 60,00", callback_data: "iptv_plan:three_months", style: "danger" }
      ],
      [{ text: "👑 Vitalício — R$ 150,00", callback_data: "iptv_plan:lifetime", style: "danger" }],
      [{ text: "💬 Consultar no suporte", callback_data: "support", style: "danger" }],
      [{ text: "↩️ Ver categorias", callback_data: "catalog" }],
      [{ text: "🏠 Menu principal", callback_data: "menu" }]
    ]
  };
}

function iptvFlowPlanKeyboard() {
  return {
    inline_keyboard: [
      [{ text: "💬 Consultar no suporte", callback_data: "support", style: "danger" }],
      [{ text: "↩️ Ver todos os planos", callback_data: "product:iptv_flow" }],
      [{ text: "🏠 Menu principal", callback_data: "menu" }]
    ]
  };
}

function productListKeyboard(categoryKey) {
  const products = PRODUCTS[categoryKey] || [];
  return {
    inline_keyboard: [
      ...products.map(product => [{
        text: `🔹 ${product.name}`,
        callback_data: `product:${product.id}`,
        style: "danger"
      }]),
      [{ text: "↩️ Ver categorias", callback_data: "catalog" }],
      [{ text: "🏠 Menu principal", callback_data: "menu" }]
    ]
  };
}

async function sendCategory(chatId, categoryKey) {
  const category = CATEGORIES[categoryKey];
  if (!category) return sendCategories(chatId);

  if (categoryKey === "iptv") return sendProduct(chatId, "iptv_flow");
  const products = PRODUCTS[categoryKey] || [];
  if (products.length) {
    return sendMessage(
      chatId,
      `<b>${category.title}</b>\n\n${category.description}\n\nEscolha o produto que deseja consultar:`,
      productListKeyboard(categoryKey)
    );
  }

  return sendMessage(
    chatId,
    `<b>${category.title}</b>\n\n${category.description}\n\n🛒 <i>Estamos organizando os produtos desta categoria. Em breve teremos novidades!</i>`,
    {
      inline_keyboard: [
        [{ text: "↩️ Ver categorias", callback_data: "catalog" }],
        [{ text: "🏠 Menu principal", callback_data: "menu" }]
      ]
    }
  );
}

async function sendProduct(chatId, productId) {
  const product = findProduct(productId);
  if (!product) return sendCategories(chatId);

  const category = CATEGORIES[product.categoryKey];
  const backButton = product.categoryKey === "iptv"
    ? { text: "↩️ Ver categorias", callback_data: "catalog" }
    : { text: `↩️ Voltar para ${category.title}`, callback_data: `category:${product.categoryKey}` };
  const productKeyboard = {
    inline_keyboard: [
      [{ text: "💬 Consultar no suporte", callback_data: "support", style: "danger" }],
      [backButton],
      [{ text: "🏠 Menu principal", callback_data: "menu" }]
    ]
  };

  if (product.id === "spotify") {
    return sendPhoto(
      chatId,
      SPOTIFY_BANNER_URL,
      "🎧 <b>Spotify Premium — 1 mês</b>\n\n💰 <b>R$ 15,00</b>\n💳 Pagamento via Pix.\n⚡ Entrega rápida pelo Telegram.\n\nToque em <b>Consultar no suporte</b> para confirmar a disponibilidade.",
      productKeyboard
    );
  }

  if (product.id === "iptv_flow") {
    const plansText = IPTV_FLOW_PLANS
      .map(plan => "• " + plan.name + ": <b>" + plan.price + "</b>")
      .join("\n");
    const caption = "📺 <b>IPTV FLOW</b>\n\n✨ Escolha o plano ideal para você:\n\n" +
      plansText + "\n\n👇 Toque em um plano para continuar.";
    return sendPhoto(chatId, IPTV_FLOW_BANNER_URL, caption, iptvFlowKeyboard());
  }

  return sendMessage(
    chatId,
    `<b>${product.name}</b>\n\n${product.description}\n\n💰 <b>Preço:</b> Sob consulta\n\nConsulte disponibilidade e condições pelo suporte.`,
    productKeyboard
  );
}
async function sendWelcome(chatId, includeNavigation = false) {
  if (includeNavigation) {
    await sendMessage(
      chatId,
      "⚡ Atalhos rápidos: abra a loja ou toque em Menu para ver todas as opções.",
      navigationReplyKeyboard()
    );
  }

  return sendPhoto(
    chatId,
    WELCOME_BANNER_URL,
    "<b>Bem-vindo(a) à loja oficial GORDINHO DU7!</b>\n\n🛍 Produtos digitais variados.\n⚡ Compra simples e entrega pelo próprio Telegram.\n\n<b>Escolha uma opção abaixo:</b>",
    mainMenuKeyboard()
  );
}

function getDailyChannelOffer() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const date = Object.fromEntries(parts.filter(part => part.type !== "literal").map(part => [part.type, part.value]));
  const dayNumber = Math.floor(Date.UTC(Number(date.year), Number(date.month) - 1, Number(date.day)) / 86400000);
  return CHANNEL_OFFERS[dayNumber % CHANNEL_OFFERS.length];
}

function buildChannelOfferCaption(offer) {
  const product = findProduct(offer.productId);
  const title = product ? product.name : offer.title;
  const priceDetails = offer.productId === "iptv_flow"
    ? IPTV_FLOW_PLANS.map(plan => "• " + plan.name + ": <b>" + plan.price + "</b>").join("\n")
    : "💰 <b>" + offer.price + "</b>";

  return "🔥 <b>OFERTA DO DIA — GORDINHO DU7</b>\n\n" +
    "✨ <b>" + title + "</b>\n" +
    offer.description + "\n\n" +
    priceDetails + "\n\n" +
    "⚡ Confira os detalhes e acesse a oferta pelo nosso bot.";
}

function channelOfferKeyboard(offer) {
  return {
    inline_keyboard: [[{
      text: "🛍 Ver oferta no bot",
      url: "https://t.me/GordinhoDU7Bot?start=produto_" + offer.productId,
      style: "danger"
    }]]
  };
}

async function publishDailyChannelOffer() {
  const channel = getChannelUsername();
  if (!channel) throw new Error("TELEGRAM_CHANNEL_USERNAME não está configurado");

  const bot = await telegramRequest("getMe", {});
  const member = await telegramRequest("getChatMember", {
    chat_id: "@" + channel,
    user_id: bot.id
  });
  const canPost = member.status === "creator" ||
    (member.status === "administrator" && member.can_post_messages !== false);
  if (!canPost) {
    throw new Error("Adicione o bot como administrador do canal com permissão para publicar mensagens.");
  }

  const offer = getDailyChannelOffer();
  const message = await sendPhoto(
    "@" + channel,
    offer.banner,
    buildChannelOfferCaption(offer),
    channelOfferKeyboard(offer)
  );

  return {
    channel: "@" + channel,
    offer: offer.title,
    messageId: message.message_id
  };
}

async function sendPromotions(chatId) {
  const offer = getDailyChannelOffer();
  return sendPhoto(
    chatId,
    offer.banner,
    buildChannelOfferCaption(offer),
    channelOfferKeyboard(offer)
  );
}

async function sendSupport(chatId) {
  const username = (process.env.TELEGRAM_SUPPORT_USERNAME || "").replace(/^@/, "").trim();
  if (username) {
    return sendMessage(chatId, "💬 <b>Suporte GORDINHO DU7</b>\nToque no botão abaixo para falar com nossa equipe.", {
      inline_keyboard: [
        [{ text: "Falar com suporte", url: `https://t.me/${username}`, style: "danger" }],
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

async function sendChannel(chatId) {
  const username = getChannelUsername();
  if (username) {
    return sendMessage(chatId, "📢 <b>Canal oficial GORDINHO DU7</b>\nEntre no canal para acompanhar novidades e ofertas.", {
      inline_keyboard: [
        [{ text: "Entrar no canal", url: `https://t.me/${username}`, style: "danger" }],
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

async function handleMessage(message) {
  const chatId = message.chat && message.chat.id;
  const userId = message.from && message.from.id;
  const text = (message.text || "").trim();
  const startMatch = text.match(/^\/start(?:@\w+)?(?:\s+([A-Za-z0-9_-]+))?$/);
  if (!chatId || !userId || !text) return;

  if (startMatch) {
    try {
      await configureTelegramMenu();
    } catch (error) {
      console.error("Could not configure Telegram command menu:", error.message);
    }
  }

  if (!(await isUserAllowed(userId, chatId))) return;

  if (startMatch) {
    const payload = startMatch[1] || "";
    if (payload.startsWith("produto_")) {
      return sendProduct(chatId, payload.slice("produto_".length));
    }
    return sendWelcome(chatId, true);
  }
  if (text === "/menu" || text === "📋 Menu" || text === "Menu") return sendWelcome(chatId, false);
  if (text === "/catalog" || text === "/produtos") return sendCategories(chatId);
  if (text === "/promocoes") return sendPromotions(chatId);
  if (text === "/suporte") return sendSupport(chatId);
  if (text === "/canal") return sendChannel(chatId);

  if (text === "/help" || text === "/ajuda") {
    return sendMessage(
      chatId,
      "🤝 <b>Ajuda GORDINHO DU7</b>\n/start — abrir a loja\n/menu — mostrar o menu principal\n/catalog — ver produtos\n/promocoes — ver ofertas\n/suporte — falar com suporte\n/canal — canal oficial",
      {
        inline_keyboard: [
          [{ text: "⬅️ Voltar ao menu", callback_data: "menu" }]
        ]
      }
    );
  }

  return sendMessage(chatId, "Use o botão Menu ao lado da caixa de mensagem para ver as opções. 😊");
}

async function handleCallback(callbackQuery) {
  const chatId = callbackQuery.message && callbackQuery.message.chat.id;
  const userId = callbackQuery.from && callbackQuery.from.id;
  const data = callbackQuery.data || "";

  await answerCallbackQuery(callbackQuery.id, "Verificando acesso...");
  if (!chatId || !userId) return;

  if (data === "check_membership") {
    try {
      const isMember = await checkChannelMembership(userId);
      if (isMember) {
        return sendWelcome(chatId, true);
      }
      return sendMembershipGate(chatId);
    } catch (error) {
      console.error("Channel membership verification failed:", error.message);
      return sendMembershipGate(chatId, true);
    }
  }

  if (!(await isUserAllowed(userId, chatId))) return;

  if (data === "menu") return sendWelcome(chatId);
  if (data === "catalog") return sendCategories(chatId);
  if (data.startsWith("category:")) {
    return sendCategory(chatId, data.slice("category:".length));
  }
  if (data.startsWith("product:")) {
    return sendProduct(chatId, data.slice("product:".length));
  }
  if (data.startsWith("iptv_plan:")) {
    const planId = data.slice("iptv_plan:".length);
    const plan = IPTV_FLOW_PLANS.find(item => item.id === planId);
    if (!plan) return sendProduct(chatId, "iptv_flow");
    const message = "📺 <b>IPTV FLOW — Plano " + plan.name + "</b>\n\n" +
      "💰 <b>" + plan.price + "</b>\n\n" +
      "⚡ Para confirmar a disponibilidade e concluir seu pedido, toque em <b>Consultar no suporte</b>.";
    return sendMessage(chatId, message, iptvFlowPlanKeyboard());
  }
  if (data === "promotions") return sendPromotions(chatId);
  if (data === "support") return sendSupport(chatId);
  if (data === "channel") return sendChannel(chatId);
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

module.exports.publishDailyChannelOffer = publishDailyChannelOffer;
