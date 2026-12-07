const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const WebAuthnChallenge = sequelize.define(
  "WebAuthnChallenge",
  {
    challenge_id: { type: DataTypes.STRING(160), primaryKey: true },
    user_id: { type: DataTypes.STRING(64), allowNull: false },
    challenge: { type: DataTypes.STRING(256), allowNull: false },
    purpose: { type: DataTypes.STRING(32), allowNull: false },
    expires_at: { type: DataTypes.DATE, allowNull: false },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "webauthn_challenges", timestamps: false }
);

module.exports = WebAuthnChallenge;
