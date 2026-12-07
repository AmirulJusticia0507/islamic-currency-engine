import { useEffect, useState } from "react";
import { api } from "../api/client";

const idr = (value) =>
  value == null
    ? "Kurs tidak tersedia"
    : new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value));

function GoldChart({ history }) {
  if (!history || history.length < 2) return <p className="text-xs text-slate-500">Belum ada riwayat harga untuk grafik.</p>;
  const prices = history.map((item) => Number(item.price_per_dinar_usd));
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const width = 700;
  const height = 220;
  const pad = 12;
  const points = prices
    .map((price, index) => {
      const x = pad + (index / (prices.length - 1)) * (width - pad * 2);
      const y = height - pad - ((price - min) / range) * (height - pad * 2);
      return `${x},${y}`;
    })
    .join(" ");
  const last = history[history.length - 1];

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Grafik harga emas per dinar dalam dolar AS">
        <polyline points={points} fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx={width - pad} cy={height - pad - ((prices.at(-1) - min) / range) * (height - pad * 2)} r="4" fill="#f59e0b" />
      </svg>
      <p className="mt-2 text-xs text-slate-500">
        Terakhir: <span className="font-bold text-amber-400">${Number(last.price_per_dinar_usd).toFixed(4)}</span>/Dinar · sumber {" "}
        <span className="font-mono">{last.source}</span> · {new Date(last.recorded_at).toLocaleString("id-ID")}
      </p>
    </div>
  );
}

export function Gold() {
  const [price, setPrice] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const [current, past] = await Promise.all([api.getGoldPrice(), api.getGoldHistory(30)]);
        if (!mounted) return;
        setPrice(current.price);
        setHistory(past.history);
        setError("");
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    const interval = setInterval(load, 120000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const cardClass = "rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6";

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div>
        <h2 className="text-xl font-black text-white">Oracle Harga Emas & Kurs Rupiah</h2>
        <p className="mt-1 text-xs text-slate-400">
          Harga XAU live · Kurs USD/IDR diperbarui berkala · 1 Dinar = 4,25 gram emas 24K.
        </p>
      </div>

      {error && <div className="rounded-xl border border-rose-900 bg-rose-900/40 px-4 py-3 text-xs text-rose-400">{error}</div>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className={cardClass}>
          <p className="text-[11px] uppercase tracking-wider text-slate-500">Harga emas · 1 gram</p>
          <p className="mt-3 text-sm font-semibold text-slate-300">{loading ? "—" : `$${Number(price?.price_per_gram_usd || 0).toFixed(4)} USD`}</p>
          <p className="mt-1 text-2xl font-black text-amber-400">{loading ? "—" : idr(price?.price_per_gram_idr)}</p>
        </div>

        <div className={cardClass}>
          <p className="text-[11px] uppercase tracking-wider text-slate-500">Harga emas · 1 dinar (4,25 g)</p>
          <p className="mt-3 text-sm font-semibold text-slate-300">{loading ? "—" : `$${Number(price?.price_per_dinar_usd || 0).toFixed(4)} USD`}</p>
          <p className="mt-1 text-2xl font-black text-emerald-400">{loading ? "—" : idr(price?.price_per_dinar_idr)}</p>
        </div>

        <div className={cardClass}>
          <p className="text-[11px] uppercase tracking-wider text-slate-500">Kurs & pembaruan</p>
          <p className="mt-3 text-2xl font-black text-white">
            {loading ? "—" : price?.usd_idr_rate ? `1 USD = ${new Intl.NumberFormat("id-ID").format(price.usd_idr_rate)} IDR` : "Kurs tidak tersedia"}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Emas: {price?.source || "—"} · Kurs: {price?.exchange_source || "—"}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {price?.exchange_updated_at ? `Kurs diperbarui ${new Date(price.exchange_updated_at).toLocaleString("id-ID")}` : ""}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
        <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-amber-400">Grafik 30 data terakhir · USD per dinar</h3>
        <GoldChart history={history} />
      </div>
    </div>
  );
}
