const db = require("../config/db.js");
const { DataTypes } = require("sequelize");

const Server = db.define("Server", {
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  baseUrl: {
    type: DataTypes.STRING,
    allowNull: false
  },
  port: {
    type: DataTypes.STRING,
    defaultValue: "3000"
  },
  expiries: {
    type: DataTypes.STRING,
    defaultValue: "7,14,30"
  },
  prices: {
    type: DataTypes.TEXT,
    defaultValue: ""
  }
});

module.exports = Server;
