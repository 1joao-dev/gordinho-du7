const { publishDailyChannelOffer } = require("../telegram");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const cronSecret = process.env.CRON_SECRET;
  const authorization = req.headers.authorization || "";
  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }

  try {
    const result = await publishDailyChannelOffer();
    return res.status(200).json({ ok: true, ...result });
  } catch (error) {
    console.error("Daily channel offer failed:", error.message);
    return res.status(500).json({ ok: false, error: "Could not publish the daily offer" });
  }
};
