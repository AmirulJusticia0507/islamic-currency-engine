import { useState } from "react";

const rupiah = (value) => new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
}).format(Number(value) || 0);

export function QrisCard() {
  const [amount, setAmount] = useState("");

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-5">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-widest text-amber-400">Bayar Sarf via QRIS</h3>
          <p className="mt-1 text-xs text-slate-400">Pembayaran Rupiah untuk pembelian Dinar</p>
        </div>
        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold text-amber-300">
          Segera tersedia
        </span>
      </div>

      <div className="grid gap-6 p-6 md:grid-cols-[1fr_220px]">
        <div className="space-y-4">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400" htmlFor="sarf-qris-amount">
            Nominal pembayaran
          </label>
          <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950 px-3 focus-within:border-emerald-600">
            <span className="text-sm font-bold text-slate-500">Rp</span>
            <input
              id="sarf-qris-amount"
              inputMode="numeric"
              type="number"
              min="1"
              step="1000"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0"
              className="w-full bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-slate-600"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Dibayar</span>
              <span className="font-semibold text-white">{rupiah(amount)}</span>
            </div>
            <div className="my-3 border-t border-slate-800" />
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Estimasi Dinar</span>
              <span className="font-semibold text-amber-300">Kurs tampil saat aktif</span>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              Jumlah Dinar final mengikuti kurs emas yang ditampilkan sebelum pembayaran dikonfirmasi.
            </p>
          </div>

          <button type="button" disabled className="w-full cursor-not-allowed rounded-lg bg-slate-700 px-4 py-3 text-sm font-bold text-slate-400">
            QRIS belum diaktifkan
          </button>
          <p className="text-[11px] leading-relaxed text-slate-500">
            Pembayaran akan diproses setelah merchant/provider QRIS terhubung. Saldo Dinar baru dicatat setelah pembayaran terkonfirmasi.
          </p>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-5 text-center">
          <div aria-hidden="true" className="grid h-28 w-28 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-4xl text-slate-600">
            ▦
          </div>
          <p className="mt-4 text-xs font-semibold text-slate-300">QR pembayaran muncul di sini</p>
          <p className="mt-1 text-[10px] text-slate-500">Setelah provider diaktifkan</p>
        </div>
      </div>
    </section>
  );
}
