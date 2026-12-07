const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const { Sequelize } = require("sequelize");
const initModels = require("../models");
const configurations = require("./sequelize-cli");

const environment = process.env.NODE_ENV || "development";
const config = configurations[environment];

if (!config) {
	throw new Error(`Configuração de banco de dados não definida para NODE_ENV=${environment}.`);
}
if (!config.database || !config.username) {
	throw new Error("Defina DB_NAME e DB_USER no arquivo .env.");
}

const sequelize = new Sequelize(config.database, config.username, config.password, {
	...config,
	logging: false
});

const models = initModels(sequelize);

module.exports = { sequelize, models };