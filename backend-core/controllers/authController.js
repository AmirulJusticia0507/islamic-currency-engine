const bcrypt = require("bcryptjs");
const { User, Role, PasskeyCredential, WebAuthnChallenge } = require("../models");
const { signToken } = require("../middleware/auth");
const { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } = require("@simplewebauthn/server");

const rpName = "Islamic Currency Engine";
const getRpId = (req) => process.env.WEBAUTHN_RP_ID || (() => { try { return new URL(req.get("origin")).hostname; } catch { return req.hostname; } })();
const getOrigin = (req) => {
  if (process.env.WEBAUTHN_ORIGIN) return process.env.WEBAUTHN_ORIGIN.split(",").map((origin) => origin.trim());
  return req.get("origin") || `https://${req.get("host")}`;
};
const consumeChallengeSafely = async (id, userId, purpose) => WebAuthnChallenge.sequelize.transaction(async (transaction) => {
  const row = await WebAuthnChallenge.findOne({ where: { challenge_id: id, user_id: userId, purpose }, transaction, lock: transaction.LOCK.UPDATE });
  if (!row || new Date(row.expires_at).getTime() < Date.now()) return null;
  const challenge = row.challenge;
  await row.destroy({ transaction });
  return challenge;
});
const saveChallenge = async ({ id, userId, challenge, purpose }) => {
  await WebAuthnChallenge.destroy({ where: { challenge_id: id } });
  await WebAuthnChallenge.create({ challenge_id: id, user_id: userId, challenge, purpose, expires_at: new Date(Date.now() + 5 * 60 * 1000) });
};
exports.passkeyRegistrationOptions = async (req, res) => {
  const targetUserId = req.params.user_id || req.user.user_id;
  const isAdminFlow = Boolean(req.params.user_id);
  if (isAdminFlow && !req.permissions.includes("user:manage")) return res.status(403).json({ error: "Tidak diizinkan mendaftarkan passkey untuk user lain" });
  const user = await User.findOne({ where: { user_id: targetUserId } });
  if (!user || user.status !== "ACTIVE") return res.status(404).json({ error: "User aktif tidak ditemukan" });
  if (isAdminFlow) {
    const enrollmentChallenge = require("crypto").randomBytes(32).toString("base64url");
    await WebAuthnChallenge.upsert({ challenge_id: `enroll:${targetUserId}`, user_id: targetUserId, challenge: enrollmentChallenge, purpose: "enroll", expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000) });
    return res.json({ pending: true, user_id: targetUserId, message: "Berikan instruksi kepada user untuk login lalu mendaftarkan passkey pada perangkatnya." });
  }
  const enrollment = await WebAuthnChallenge.findOne({ where: { challenge_id: `enroll:${targetUserId}`, user_id: targetUserId, purpose: "enroll" } });
  if (!enrollment || new Date(enrollment.expires_at).getTime() < Date.now()) return res.status(403).json({ error: "Admin belum membuka pendaftaran passkey untuk akun ini." });
  await enrollment.destroy();
  const existing = await PasskeyCredential.findAll({ where: { user_id: targetUserId } });
  const options = await generateRegistrationOptions({
    rpName,
    rpID: getRpId(req),
    userName: user.user_id,
    userDisplayName: user.user_id,
    attestationType: "none",
    excludeCredentials: existing.map((entry) => ({ id: entry.credential_id, transports: entry.transports })),
    authenticatorSelection: { residentKey: "preferred", userVerification: "required" },
  });
  await saveChallenge({ id: `register:${targetUserId}`, userId: targetUserId, challenge: options.challenge, purpose: "register" });
  res.json(options);
};

exports.verifyPasskeyRegistration = async (req, res) => {
  const targetUserId = req.params.user_id || req.user.user_id;
  const isAdminFlow = targetUserId !== req.user.user_id;
  if (isAdminFlow && !req.permissions.includes("user:manage")) return res.status(403).json({ error: "Tidak diizinkan mendaftarkan passkey untuk user lain" });
  const challengeKey = `register:${targetUserId}`;
  const expectedChallenge = await consumeChallengeSafely(challengeKey, targetUserId, "register");
  if (!expectedChallenge) return res.status(400).json({ error: "Sesi pendaftaran kedaluwarsa. Mulai lagi." });
  const verification = await verifyRegistrationResponse({
    response: req.body,
    expectedChallenge,
    expectedOrigin: getOrigin(req),
    expectedRPID: getRpId(req),
    requireUserVerification: true,
  });
  if (!verification.verified || !verification.registrationInfo) return res.status(400).json({ error: "Verifikasi passkey gagal" });
  if (isAdminFlow && !verification.registrationInfo.credentialDeviceType) return res.status(400).json({ error: "Authenticator tidak memenuhi verifikasi passkey" });
  const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
  await PasskeyCredential.create({
    credential_id: credential.id,
    user_id: targetUserId,
    public_key: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
    transports: req.body.response?.transports || [],
    device_name: String(req.body.device_name || `${credentialDeviceType}${credentialBackedUp ? " (tersinkron)" : ""}`).slice(0, 100),
  });
  res.status(201).json({ verified: true, user_id: targetUserId });
};

exports.passkeyAuthenticationOptions = async (req, res) => {
  const userId = String(req.body.user_id || "").trim();
  if (!userId) return res.status(400).json({ error: "user_id wajib diisi" });
  const user = await User.findOne({ where: { user_id: userId, status: "ACTIVE" } });
  if (!user) return res.status(401).json({ error: "Passkey tidak ditemukan untuk akun ini" });
  const credentials = await PasskeyCredential.findAll({ where: { user_id: userId } });
  if (!credentials.some((entry) => entry.public_key)) return res.status(404).json({ error: "Belum ada passkey terdaftar. Masuk dengan password lalu daftarkan biometrik di halaman Admin User." });
  const activeCredentials = credentials.filter((entry) => entry.public_key);
  const options = await generateAuthenticationOptions({
    rpID: getRpId(req),
    allowCredentials: activeCredentials.map((entry) => ({ id: entry.credential_id, transports: entry.transports })),
    userVerification: "required",
  });
  await saveChallenge({ id: `login:${userId}`, userId, challenge: options.challenge, purpose: "login" });
  res.json(options);
};

exports.verifyPasskeyAuthentication = async (req, res) => {
  const userId = String(req.body.user_id || "").trim();
  const expectedChallenge = await consumeChallengeSafely(`login:${userId}`, userId, "login");
  if (!expectedChallenge) return res.status(400).json({ error: "Sesi login passkey kedaluwarsa. Coba lagi." });
  const user = await User.findOne({ where: { user_id: userId, status: "ACTIVE" }, include: [{ model: Role, as: "roles" }] });
  const credential = await PasskeyCredential.findOne({ where: { credential_id: req.body.id, user_id: userId } });
  if (credential && !credential.public_key) return res.status(401).json({ error: "Passkey belum didaftarkan oleh pemilik akun." });
  if (!user || !credential) return res.status(401).json({ error: "Passkey tidak terdaftar untuk akun ini" });
  const verification = await verifyAuthenticationResponse({
    response: req.body,
    expectedChallenge,
    expectedOrigin: getOrigin(req),
    expectedRPID: getRpId(req),
    credential: {
      id: credential.credential_id,
      publicKey: Buffer.from(credential.public_key, "base64url"),
      counter: Number(credential.counter),
      transports: credential.transports,
    },
    requireUserVerification: true,
  });
  if (!verification.verified) return res.status(401).json({ error: "Verifikasi passkey gagal" });
  credential.counter = verification.authenticationInfo.newCounter;
  await credential.save();
  res.json({ user: { user_id: user.user_id, roles: user.roles.map((role) => role.name) }, token: signToken(user) });
};

exports.listPasskeys = async (req, res) => {
  const credentials = await PasskeyCredential.findAll({ where: { user_id: req.params.user_id }, order: [["created_at", "DESC"]] });
  const enrollment = await WebAuthnChallenge.findOne({ where: { challenge_id: `enroll:${req.params.user_id}`, user_id: req.params.user_id, purpose: "enroll" } });
  const passkeys = credentials.map((entry) => ({ ...entry.toJSON(), pending: false, public_key: undefined }));
  if (enrollment && new Date(enrollment.expires_at).getTime() >= Date.now()) {
    passkeys.unshift({ credential_id: "enrollment", device_name: "Pendaftaran menunggu user", created_at: enrollment.created_at, pending: true });
  }
  res.json({ passkeys });
};

exports.revokePasskey = async (req, res) => {
  const credentialId = req.params.credential_id === "enrollment" ? `enrollment:${req.params.user_id}` : req.params.credential_id;
  const deleted = await PasskeyCredential.destroy({ where: { credential_id: credentialId, user_id: req.params.user_id } });
  if (!deleted) return res.status(404).json({ error: "Passkey tidak ditemukan" });
  res.json({ revoked: true });
};

exports.register = async (req, res) => {
  const { user_id, password, role } = req.body;
  if (!user_id || !password) return res.status(400).json({ error: "user_id dan password wajib diisi" });
  if (password.length < 6) return res.status(400).json({ error: "password minimal 6 karakter" });

  const existing = await User.findOne({ where: { user_id } });
  if (existing) return res.status(409).json({ error: "user_id sudah terdaftar" });

  const roleName = (role || "USER").toUpperCase();
  const roleRecord = await Role.findOne({ where: { name: roleName } });
  if (!roleRecord) return res.status(400).json({ error: `role tidak dikenal: ${roleName}` });

  const user = await User.create({ user_id, password_hash: bcrypt.hashSync(password, 10), status: "ACTIVE" });
  await user.addRole(roleRecord);

  res.status(201).json({ user: { user_id: user.user_id, roles: [roleName] }, token: signToken(user) });
};

exports.login = async (req, res) => {
  const { user_id, password } = req.body;
  if (!user_id || !password) return res.status(400).json({ error: "user_id dan password wajib diisi" });

  const user = await User.findOne({ where: { user_id }, include: [{ model: Role, as: "roles" }] });
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "kredensial salah" });
  }
  if (user.status !== "ACTIVE") return res.status(403).json({ error: "akun dinonaktifkan" });

  res.json({ user: { user_id: user.user_id, roles: user.roles.map((r) => r.name) }, token: signToken(user) });
};

exports.me = async (req, res) => {
  res.json({ user: { user_id: req.user.user_id, roles: req.roles, permissions: req.permissions } });
};

exports.listUsers = async (req, res) => {
  const users = await User.findAll({ include: [{ model: Role, as: "roles" }], attributes: ["id", "user_id", "status", "created_at"] });
  res.json({ users: users.map((u) => ({ id: u.id, user_id: u.user_id, status: u.status, roles: u.roles.map((r) => r.name) })) });
};

exports.assignRole = async (req, res) => {
  const { user_id } = req.params;
  const { role } = req.body;
  const user = await User.findOne({ where: { user_id } });
  const roleRecord = await Role.findOne({ where: { name: String(role).toUpperCase() } });
  if (!user || !roleRecord) return res.status(404).json({ error: "user atau role tidak ditemukan" });

  await user.setRoles([roleRecord]);
  const fresh = await User.findByPk(user.id, { include: [{ model: Role, as: "roles" }] });
  res.json({ user: { user_id: fresh.user_id, roles: fresh.roles.map((r) => r.name) } });
};
