const { UserWallet, WebAuthnChallenge, PasskeyCredential } = require("../models");
const { issueBiometricToken } = require("../utils/biometric");
const { generateAuthenticationOptions, verifyAuthenticationResponse } = require("@simplewebauthn/server");

const getRpId = (req) => process.env.WEBAUTHN_RP_ID || (() => { try { return new URL(req.get("origin")).hostname; } catch { return req.hostname; } })();
const getOrigin = (req) => {
  if (process.env.WEBAUTHN_ORIGIN) return process.env.WEBAUTHN_ORIGIN.split(",").map((origin) => origin.trim());
  return req.get("origin") || `https://${req.get("host")}`;
};
exports.transferOptions = async (req, res) => {
  const credentials = await PasskeyCredential.findAll({ where: { user_id: req.user.user_id } });
  const activeCredentials = credentials.filter((item) => item.public_key);
  if (!activeCredentials.length) return res.status(404).json({ error: "Daftarkan sidik jari/passkey Anda dari halaman Admin User terlebih dahulu." });
  const options = await generateAuthenticationOptions({
    rpID: getRpId(req),
    allowCredentials: activeCredentials.map((item) => ({ id: item.credential_id, transports: item.transports })),
    userVerification: "required",
  });
  const challengeId = `transfer:${req.user.user_id}:${options.challenge}`;
  await WebAuthnChallenge.create({ challenge_id: challengeId, user_id: req.user.user_id, challenge: options.challenge, purpose: "transfer", expires_at: new Date(Date.now() + 2 * 60 * 1000) });
  res.json(options);
};

exports.verifyTransfer = async (req, res) => {
  const { wallet_address, challenge } = req.body;
  const challengeKey = `transfer:${req.user.user_id}:${challenge}`;
  const pending = await WebAuthnChallenge.sequelize.transaction(async (transaction) => {
    const row = await WebAuthnChallenge.findOne({ where: { challenge_id: challengeKey, user_id: req.user.user_id, purpose: "transfer" }, transaction, lock: transaction.LOCK.UPDATE });
    if (!row || new Date(row.expires_at).getTime() < Date.now()) return null;
    await row.destroy({ transaction });
    return row.challenge;
  });
  if (!wallet_address || !challenge || !pending) {
    return res.status(400).json({ error: "Sesi otorisasi biometrik tidak valid atau kedaluwarsa." });
  }
  const wallet = await UserWallet.findOne({ where: { wallet_address, user_id: req.user.user_id } });
  if (!wallet) return res.status(403).json({ error: "Wallet ini tidak terhubung ke akun Anda." });
  const credential = await PasskeyCredential.findOne({ where: { credential_id: req.body.id, user_id: req.user.user_id } });
  if (!credential || !credential.public_key) return res.status(401).json({ error: "Passkey tidak terdaftar untuk akun ini." });
  const verification = await verifyAuthenticationResponse({
    response: req.body,
    expectedChallenge: pending,
    expectedOrigin: getOrigin(req),
    expectedRPID: getRpId(req),
    credential: { id: credential.credential_id, publicKey: Buffer.from(credential.public_key, "base64url"), counter: Number(credential.counter), transports: credential.transports },
    requireUserVerification: true,
  });
  if (!verification.verified) return res.status(401).json({ error: "Verifikasi biometrik gagal." });
  credential.counter = verification.authenticationInfo.newCounter;
  await credential.save();
  const token = issueBiometricToken(wallet_address, credential.credential_id, req.user.user_id);
  const tokenPayload = require("../utils/biometric").verifyBiometricToken(token);
  await WebAuthnChallenge.create({ challenge_id: `token:${tokenPayload.j}`, user_id: req.user.user_id, challenge: tokenPayload.j, purpose: "transfer_token", expires_at: new Date(tokenPayload.exp) });
  res.json({ ok: true, token, expires_in_seconds: 120, device_id: credential.credential_id });
};
