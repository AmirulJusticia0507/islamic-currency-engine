import { useEffect, useState } from "react";
import { Navbar } from "./components/Navbar";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Transactions } from "./pages/Transactions";
import { Reserves } from "./pages/Reserves";
import { Legal } from "./pages/Legal";
import { Gold } from "./pages/Gold";
import { Admin } from "./pages/Admin";
import { Audit } from "./pages/Audit";
import { browserSupportsWebAuthn, startRegistration } from "@simplewebauthn/browser";
import { api, getToken, setToken } from "./api/client";

const PAGES = {
  dashboard: Dashboard,
  transactions: Transactions,
  reserves: Reserves,
  legal: Legal,
  gold: Gold,
  admin: Admin,
  audit: Audit,
  escrow: Audit,
};

export default function App() {
  const [auth, setAuth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState("dashboard");
  const [theme, setTheme] = useState(() => window.localStorage.getItem("idce_theme") || "dark");
  const [passkeySetup, setPasskeySetup] = useState("");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("idce_theme", theme);
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = theme === "dark" ? "#020617" : "#f8fafc";
  }, [theme]);

  useEffect(() => {
    if (!getToken()) return setLoading(false);
    api.me().then((d) => {
      setAuth(d.user);
      if (d.user.permissions?.includes("transaction.transfer")) {
        api.passkeyRegistrationOptions().then((options) => {
          if (!options.pending) setPasskeySetup("Admin membuka pendaftaran biometrik untuk akun ini.");
        }).catch(() => {});
      }
    }).catch(() => setToken("")).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-3 text-slate-400 text-sm" role="status" aria-live="polite">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-emerald-400" aria-hidden="true" />
      <span>Menyiapkan aplikasi…</span>
    </div>
  );

  if (!auth) {
    return (
      <Login
        theme={theme}
        onThemeToggle={() => setTheme((current) => current === "dark" ? "light" : "dark")}
        onLogin={(user) => {
          setAuth(user);
          setActive("dashboard");
          if (user.permissions?.includes("transaction.transfer")) {
            api.passkeyRegistrationOptions().then((options) => {
              if (!options.pending) setPasskeySetup("Admin membuka pendaftaran biometrik untuk akun ini.");
            }).catch(() => {});
          }
        }}
      />
    );
  }

  const perms = auth.permissions || [];
  const Page = PAGES[active] || Dashboard;

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar
        active={active}
        onChange={setActive}
        permissions={perms}
        user={auth}
        theme={theme}
        onThemeToggle={() => setTheme((current) => current === "dark" ? "light" : "dark")}
        onLogout={() => {
          setToken("");
          setAuth(null);
        }}
      />
      {passkeySetup && (
        <div className="mx-auto mt-4 max-w-4xl rounded-xl border border-amber-800 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{passkeySetup}</span>
            <button type="button" onClick={async () => {
              try {
                if (!browserSupportsWebAuthn()) throw new Error("Browser ini belum mendukung passkey/WebAuthn.");
                const options = await api.passkeyRegistrationOptions();
                const credential = await startRegistration({ optionsJSON: options });
                await api.passkeyRegistrationVerify(null, { ...credential, device_name: `Perangkat ${new Date().toLocaleDateString("id-ID")}` });
                setPasskeySetup("");
              } catch (error) { setPasskeySetup(error.message); }
            }} className="rounded-lg bg-amber-600 px-3 py-1.5 font-bold text-slate-950">Daftarkan sidik jari / Face ID</button>
          </div>
        </div>
      )}
      <main className="pb-16">
        <Page permissions={perms} section={active} />
      </main>
    </div>
  );
}
