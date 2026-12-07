import { useState } from "react";
import { api, setToken } from "../api/client";
import { browserSupportsWebAuthn, startAuthentication } from "@simplewebauthn/browser";

export function Login({ onLogin, theme = "dark", onThemeToggle }) {
  const [user_id, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("login");
  const [passkeyBusy, setPasskeyBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = mode === "login" ? await api.login({ user_id, password }) : await api.register({ user_id, password });
      setToken(res.token);
      const me = await api.me();
      onLogin(me.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const signInWithPasskey = async () => {
    setError("");
    if (!user_id.trim()) return setError("Isi User ID dulu untuk masuk dengan passkey.");
    if (!browserSupportsWebAuthn()) return setError("Browser ini belum mendukung passkey. Coba Chrome, Edge, atau Safari terbaru.");
    setPasskeyBusy(true);
    try {
      const options = await api.passkeyLoginOptions({ user_id: user_id.trim() });
      const credential = await startAuthentication({ optionsJSON: options });
      const result = await api.passkeyLoginVerify({ ...credential, user_id: user_id.trim() });
      setToken(result.token);
      const me = await api.me();
      onLogin(me.user);
    } catch (err) {
      setError(err.message || "Login passkey dibatalkan atau gagal.");
    } finally {
      setPasskeyBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <button
        type="button"
        onClick={onThemeToggle}
        aria-label={theme === "dark" ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
        className="fixed right-4 top-4 grid h-10 w-10 place-items-center rounded-lg border border-slate-700 bg-slate-900 text-lg text-amber-300 hover:bg-slate-800"
      >
        {theme === "dark" ? "☀" : "☾"}
      </button>
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-6">
        <div className="text-center space-y-1">
          <span className="text-3xl">☪️</span>
          <h1 className="text-lg font-black text-white tracking-wide">IDCE ACCESS</h1>
          <p className="text-[11px] text-amber-400 uppercase tracking-widest">Role & Permission Management</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-slate-500">User ID</label>
<input
              value={user_id}
              onChange={(e) => setUser(e.target.value)}
              className="mt-1 w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-700"
              required
            />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-slate-500">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-700"
              required
            />
          </div>
          {error && <p className="text-xs text-rose-400 bg-rose-900/40 border border-rose-900 rounded-lg px-3 py-2">{error}</p>}
          <button className="w-full px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-lg transition-all shadow-md shadow-emerald-700/20">
            {loading ? (mode === "login" ? "Sedang masuk…" : "Membuat akun…") : mode === "login" ? "Masuk" : "Daftar"}
          </button>
        </form>
        {mode === "login" && <button type="button" onClick={signInWithPasskey} disabled={passkeyBusy} className="w-full px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white font-bold text-sm rounded-lg border border-slate-700">{passkeyBusy ? "Menunggu autentikasi..." : "Masuk dengan Sidik Jari / Face ID"}</button>}
        <button onClick={() => setMode(mode === "login" ? "register" : "login")} className="w-full text-center text-[11px] text-slate-400 hover:text-white">
          {mode === "login" ? "Belum punya akun? Daftar (role USER)" : "Sudah punya akun? Masuk"}
        </button>
        <div className="border-t border-slate-800 pt-4 text-[11px] text-slate-500 leading-relaxed">
          Gunakan kredensial akun yang diberikan administrator. Pendaftaran mandiri membuat akun dengan role USER.
        </div>
      </div>
    </div>
  );
}
