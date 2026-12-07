const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const PasskeyCredential = sequelize.define(
  "PasskeyCredential",
  {
    credential_id: { type: DataTypes.STRING(1024), primaryKey: true },
    user_id: { type: DataTypes.STRING(64), allowNull: false },
    public_key: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    counter: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    transports: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    device_name: { type: DataTypes.STRING(100), allowNull: false },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  { tableName: "passkey_credentials", timestamps: false }
);

module.exports = PasskeyCredential;
