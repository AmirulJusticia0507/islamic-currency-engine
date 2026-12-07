const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", perm: "dashboard.view" },
  { key: "transactions", label: "Transaksi Sarf", perm: "transaction.read" },
  { key: "gold", label: "Harga Emas", perm: "oracle.read" },
  { key: "reserves", label: "Vault Audit", perm: "reserve.read" },
  { key: "legal", label: "Legal & Notaris", perm: "legal.read" },
  { key: "audit", label: "Audit & Escrow", perm: "audit.read" },
  { key: "admin", label: "Admin User", perm: "user:manage" },
];

export function Navbar({ active, onChange, permissions = [], onLogout, user }) {
  const visible = NAV_ITEMS.filter((item) => permissions.includes(item.perm) || permissions.includes("user:manage"));
  const roles = user?.roles?.join(", ") || "Pengguna";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex min-h-[68px] items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-amber-400/30 bg-slate-900 text-xl text-amber-300">
              ☪
            </span>
            <div className="min-w-0">
              <h1 className="whitespace-nowrap text-xs font-black uppercase leading-tight tracking-wide text-white sm:text-sm">
                Islamic Currency Engine
              </h1>
              <p className="mt-1 hidden text-[10px] uppercase tracking-[0.16em] text-amber-400 sm:block">
                Admin · Auditor · Notaris Panel
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="max-w-32 text-right sm:max-w-48">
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

        <nav aria-label="Navigasi utama" className="-mx-1 flex gap-1 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {visible.map((item) => (
            <button
              key={item.key}
              onClick={() => onChange(item.key)}
              aria-current={active === item.key ? "page" : undefined}
              className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-semibold transition-colors sm:px-4 ${
                active === item.key
                  ? "border-emerald-600 bg-emerald-700 text-white shadow-sm shadow-emerald-950/50"
                  : "border-transparent text-slate-400 hover:border-slate-700 hover:bg-slate-800/70 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
