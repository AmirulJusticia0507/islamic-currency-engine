import { useEffect, useState } from "react";
import { api } from "../api/client";

const ROLE_OPTIONS = ["ADMIN", "AUDITOR", "NOTARY", "LEGAL", "USER"];

export function Admin() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [passkeys, setPasskeys] = useState({});
  const [notice, setNotice] = useState("");

  const load = async () => {
    try {
      const { users: rows } = await api.listUsers();
      setUsers(rows);
      const entries = await Promise.all(rows.map(async (user) => {
        try { return [user.user_id, (await api.listPasskeys(user.user_id)).passkeys]; }
        catch { return [user.user_id, []]; }
      }));
      setPasskeys(Object.fromEntries(entries));
    } catch (e) { setError(e.message); }
  };

  useEffect(() => {
    load();
  }, []);

  const onRole = async (user, role) => {
    setBusyId(user.id);
    setError("");
    try {
      await api.assignRole(user.user_id, role);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const registerPasskey = async (user) => {
    setBusyId(user.id); setError(""); setNotice("");
    try {
      const response = await api.passkeyRegistrationOptions(user.user_id);
      setNotice(response.message || `Pendaftaran biometrik untuk ${user.user_id} sudah dibuka. Minta user menyelesaikan pendaftaran dari perangkatnya.`);
      await load();
    } catch (e) { setError(e.message || "Pendaftaran passkey gagal."); }
    finally { setBusyId(null); }
  };

  const revokePasskey = async (user, credentialId) => {
    setBusyId(user.id); setError("");
    try { await api.revokePasskey(user.user_id, credentialId); await load(); }
    catch (e) { setError(e.message); }
    finally { setBusyId(null); }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      <div>
        <h2 className="text-xl font-black text-white">Administrasi User & Role (RBAC)</h2>
        <p className="text-xs text-slate-400">Kelola akses dashboard · setiap permission di-verifikasi server via JWT.</p>
      </div>

      {error && <div className="bg-rose-900/40 text-rose-400 border border-rose-900 rounded-xl px-4 py-3 text-xs">{error}</div>}
      {notice && <div className="bg-emerald-900/30 text-emerald-300 border border-emerald-800 rounded-xl px-4 py-3 text-xs">{notice}</div>}

      <div className="bg-slate-900 border border-slate-800 rounded-2xl divide-y divide-slate-800 overflow-hidden">
        <div className="hidden md:grid md:grid-cols-[1fr_1fr_1.5fr_1.3fr] gap-4 px-6 py-3 text-[10px] uppercase tracking-widest text-slate-500 font-bold">
          <span>User ID</span>
          <span>Status</span>
          <span>Role</span>
          <span>Sidik Jari / Passkey</span>
        </div>
        {users.map((u) => (
          <div key={u.id} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1.5fr_1.3fr] gap-3 md:gap-4 items-center px-6 py-4">
            <span className="text-xs font-mono text-white">{u.user_id}</span>
            <span className={`text-[11px] font-bold ${u.status === "ACTIVE" ? "text-emerald-400" : "text-rose-400"}`}>{u.status}</span>
            <div className="flex flex-wrap gap-2 items-center">
              <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-800 border border-slate-700 rounded-full text-amber-300">
                {u.roles?.map((r) => r.name).join(", ") || "-"}
              </span>
              <select
                value=""
                disabled={busyId === u.id}
                onChange={(e) => onRole(u, e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white focus:outline-none disabled:opacity-40"
              >
                <option value="">Ganti role…</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              {(passkeys[u.user_id] || []).map((p) => <span key={p.credential_id} className="inline-flex items-center gap-1 rounded-full bg-emerald-950 px-2 py-1 text-[10px] text-emerald-300">{p.pending ? "Pendaftaran menunggu user" : p.device_name}<button type="button" onClick={() => revokePasskey(u, p.credential_id)} className="ml-1 text-rose-300" aria-label="Hapus passkey">×</button></span>)}
              <button type="button" disabled={busyId === u.id} onClick={() => registerPasskey(u)} className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] text-white disabled:opacity-50">{passkeys[u.user_id]?.length ? "+ Minta pendaftaran" : "Aktifkan pendaftaran"}</button>
            </div>
          </div>
        ))}
        {!users.length && <div className="px-6 py-4 text-sm text-slate-400">Tidak ada user.</div>}
      </div>
      <p className="text-xs text-slate-500">Admin membuka pendaftaran untuk akun. Pemilik akun harus login dan mendaftarkan sidik jari/Face ID sendiri dari perangkat PWA-nya; data biometrik tidak pernah dikirim ke server.</p>
    </div>
  );
}
