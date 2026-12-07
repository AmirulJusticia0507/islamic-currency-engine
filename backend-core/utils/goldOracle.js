const { GoldPrice } = require("../models");
const { DINAR_GRAM } = require("./shariahValidator");

const GRAM_PER_TROY_OUNCE = 31.1034768;
const DEFAULT_PRICE_PER_GRAM_USD = 62.0; // fallback statis bila oracle mati
let lastFetchAt = 0;
let cached = null;

async function fetchLivePriceUsd() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch("https://api.gold-api.com/price/XAU", { signal: controller.signal });
    if (!res.ok) throw new Error("oracle status " + res.status);
    const data = await res.json();
    const pricePerOunceUsd = Number(data.price);
    if (!(pricePerOunceUsd > 0)) throw new Error("harga invalid");
    return { perGramUsd: pricePerOunceUsd / GRAM_PER_TROY_OUNCE, source: "LIVE" };
  } catch {
    return { perGramUsd: DEFAULT_PRICE_PER_GRAM_USD, source: "DEFAULT" };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchUsdIdrRate() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", { signal: controller.signal });
    if (!res.ok) throw new Error("kurs status " + res.status);
    const data = await res.json();
    const rate = Number(data?.rates?.IDR);
    if (data?.result !== "success" || !(rate > 0)) throw new Error("kurs USD/IDR invalid");
    return { rate, source: "open.er-api.com", updatedAt: data.time_last_update_utc || null };
  } catch {
    return { rate: null, source: "UNAVAILABLE", updatedAt: null };
  } finally {
    clearTimeout(timer);
  }
}

async function getCurrentPrice({ force = false } = {}) {
  const now = Date.now();
  if (!force && cached && now - lastFetchAt < 60_000) return cached;

  const { perGramUsd, source } = await fetchLivePriceUsd();
  const pricePerDinarUsd = perGramUsd * DINAR_GRAM;
  const exchange = await fetchUsdIdrRate();

  const rec = await GoldPrice.create({
    price_per_gram_usd: perGramUsd,
    price_per_dinar_usd: pricePerDinarUsd,
    source,
  });

  cached = {
    price_per_gram_usd: Number(perGramUsd.toFixed(4)),
    price_per_dinar_usd: Number(pricePerDinarUsd.toFixed(4)),
    usd_idr_rate: exchange.rate ? Number(exchange.rate.toFixed(2)) : null,
    price_per_gram_idr: exchange.rate ? Number((perGramUsd * exchange.rate).toFixed(0)) : null,
    price_per_dinar_idr: exchange.rate ? Number((pricePerDinarUsd * exchange.rate).toFixed(0)) : null,
    exchange_source: exchange.source,
    exchange_updated_at: exchange.updatedAt,
    source,
    updated_at: rec.recorded_at,
  };
  lastFetchAt = now;
  return cached;
}

async function getHistory(limit = 30) {
  const rows = await GoldPrice.findAll({ order: [["recorded_at", "DESC"]], limit: Number(limit) || 30 });
  return rows.reverse().map((r) => ({
    price_per_gram_usd: r.price_per_gram_usd,
    price_per_dinar_usd: r.price_per_dinar_usd,
    source: r.source,
    recorded_at: r.recorded_at,
  }));
}

module.exports = { getCurrentPrice, getHistory };
