const BASE_URL = import.meta.env.VITE_API_URL || "/api";

let _token = localStorage.getItem("idce_token") || "";

export const setToken = (t) => {
  _token = t;
  if (t) localStorage.setItem("idce_token", t);
  else localStorage.removeItem("idce_token");
};
export const getToken = () => _token;

async function request(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (_token) headers.Authorization = `Bearer ${_token}`;
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers,
      signal: AbortSignal.timeout(20000),
      ...options,
      cache: "no-store",
    });
  } catch (err) {
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      throw new Error("Server terlalu lama merespons. Coba lagi beberapa saat.");
    }
    throw new Error("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.reason || `HTTP ${res.status}`);
  return data;
}

export const api = {
  register: (body) => request("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body) => request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  passkeyLoginOptions: (body) => request("/auth/passkey/login/options", { method: "POST", body: JSON.stringify(body) }),
  passkeyLoginVerify: (body) => request("/auth/passkey/login/verify", { method: "POST", body: JSON.stringify(body) }),
  me: () => request("/auth/me"),
  listUsers: () => request("/auth/users"),
  assignRole: (userId, role) => request(`/auth/users/${userId}/roles`, { method: "POST", body: JSON.stringify({ role }) }),
  passkeyRegistrationOptions: (userId) => request(userId ? `/auth/users/${encodeURIComponent(userId)}/passkeys/options` : "/auth/passkey/register/options", { method: "POST", body: "{}" }),
  passkeyRegistrationVerify: (userId, body) => request(userId ? `/auth/users/${encodeURIComponent(userId)}/passkeys/verify` : "/auth/passkey/register/verify", { method: "POST", body: JSON.stringify(body) }),
  listPasskeys: (userId) => request(`/auth/users/${encodeURIComponent(userId)}/passkeys`),
  revokePasskey: (userId, credentialId) => request(`/auth/users/${encodeURIComponent(userId)}/passkeys/${encodeURIComponent(credentialId)}`, { method: "DELETE" }),
  getReserves: () => request("/reserves"),
  getAudit: () => request("/reserves/audit"),
  createReserve: (body) => request("/reserves", { method: "POST", body: JSON.stringify(body) }),
  getTransactions: (params) => request(`/transactions${params ? "?" + new URLSearchParams(params) : ""}`),
  transfer: (body) => request("/transactions/transfer", { method: "POST", body: JSON.stringify(body) }),
  verifySignature: (hash, notarySignature) =>
    request(`/transactions/${hash}/verify`, { method: "POST", body: JSON.stringify({ notary_signature: notarySignature }) }),
  getLegalPartners: () => request("/legal/partners"),
  getLegalContracts: () => request("/legal/contracts"),
  createPartner: (body) => request("/legal/partners", { method: "POST", body: JSON.stringify(body) }),
  createContract: (body) => request("/legal/contracts", { method: "POST", body: JSON.stringify(body) }),
  verifyLegalContract: (id) => request(`/legal/contracts/${id}/verify`),
  legalPdfUrl: (id) => request(`/legal/contracts/${id}/pdf`),
  getWallets: (addr) => request(`/wallets/${addr}`),
  transferBiometricOptions: () => request("/biometric/transfer/options", { method: "POST", body: "{}" }),
  verifyTransferBiometric: (body) => request("/biometric/transfer/verify", { method: "POST", body: JSON.stringify(body) }),
  getQrisImage: (wallet, amount) => request(`/qris/${wallet}/qr${amount ? `?amount=${amount}` : ""}`),
  getQrisPayload: (wallet, amount) => request(`/qris/${wallet}/payload${amount ? `?amount=${amount}` : ""}`),
  getGoldPrice: () => request("/oracle/gold"),
  getGoldHistory: (limit) => request(`/oracle/gold/history${limit ? `?limit=${limit}` : ""}`),
  getAuditLogs: (params) => request(`/audit${params ? "?" + new URLSearchParams(params) : ""}`),
  getNotifications: () => request("/notifications"),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: "POST" }),
  listEscrows: () => request("/escrows"),
  createEscrow: (body) => request("/escrows", { method: "POST", body: JSON.stringify(body) }),
  releaseEscrow: (id) => request(`/escrows/${id}/release`, { method: "POST" }),
  refundEscrow: (id) => request(`/escrows/${id}/refund`, { method: "POST" }),
  listDisputes: () => request("/escrows/disputes"),
  openDispute: (body) => request("/escrows/dispute", { method: "POST", body: JSON.stringify(body) }),
  resolveDispute: (id, body) => request(`/escrows/disputes/${id}/resolve`, { method: "POST", body: JSON.stringify(body) }),
};
