import { useState } from "react";

const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", perm: "dashboard.view" },
  { key: "transactions", label: "Transaksi Sarf", perm: "transaction.read" },
  { key: "gold", label: "Harga Emas", perm: "oracle.read" },
  { key: "reserves", label: "Vault Audit", perm: "reserve.read" },
  { key: "legal", label: "Legal & Notaris", perm: "legal.read" },
  { key: "audit", label: "Audit Log", perm: "audit.read" },
  { key: "escrow", label: "Escrow & Sengketa", perm: "escrow.read" },
  { key: "admin", label: "Admin User", perm: "user:manage" },
];

export function Navbar({ active, onChange, permissions = [], onLogout, user, theme, onThemeToggle }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const visible = NAV_ITEMS.filter((item) => permissions.includes(item.perm) || permissions.includes("user:manage"));
  const roles = user?.roles?.join(", ") || "Pengguna";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex min-h-16 items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onChange("dashboard");
              setMenuOpen(false);
            }}
            aria-label="Kembali ke Dashboard"
            title="Kembali ke Dashboard"
            className="flex min-w-0 items-center gap-2.5 rounded-lg text-left outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-emerald-400 sm:gap-3"
          >
            <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-amber-400/30 bg-slate-900 text-lg text-amber-300 sm:h-10 sm:w-10">
              ☪
            </span>
            <div className="min-w-0">
              <h1 className="whitespace-nowrap text-[10px] font-black uppercase leading-tight tracking-wide text-white sm:text-sm">
                Islamic Currency Engine
              </h1>
              <p className="mt-1 hidden text-[10px] uppercase tracking-[0.16em] text-amber-400 sm:block">
                Admin · Auditor · Notaris Panel
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onThemeToggle}
              aria-label={theme === "dark" ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
              title={theme === "dark" ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
              className="grid h-10 w-10 place-items-center rounded-lg border border-slate-700 bg-slate-900 text-lg text-amber-300 transition-colors hover:bg-slate-800"
            >
              {theme === "dark" ? "☀" : "☾"}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="main-navigation-panel"
              className="flex h-10 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                {menuOpen ? <path d="m5 5 10 10M15 5 5 15" strokeLinecap="round" /> : <path d="M3 5h14M3 10h14M3 15h14" strokeLinecap="round" />}
              </svg>
              <span>{menuOpen ? "Tutup" : "Menu"}</span>
            </button>
          </div>
        </div>

        {menuOpen && (
          <div id="main-navigation-panel" className="mb-3 rounded-xl border border-slate-800 bg-slate-900 p-3 shadow-xl shadow-black/20 sm:p-4">
            <nav aria-label="Navigasi utama" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {visible.map((item) => (
                <button
                  key={item.key}
                  onClick={() => {
                    onChange(item.key);
                    setMenuOpen(false);
                  }}
                  aria-current={active === item.key ? "page" : undefined}
                  className={`rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                    active === item.key
                      ? "border-emerald-600 bg-emerald-700 text-white"
                      : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-200">{user?.user_id || "Pengguna"}</p>
                <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-amber-400">{roles}</p>
              </div>
              <button
                onClick={onLogout}
                className="rounded-lg border border-rose-800/70 bg-rose-950/70 px-3 py-2 text-xs font-bold text-rose-100 transition-colors hover:bg-rose-800"
              >
                Keluar
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
