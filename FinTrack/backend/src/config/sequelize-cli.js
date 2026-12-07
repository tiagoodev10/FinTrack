const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const databaseConfig = {
	username: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
	database: process.env.DB_NAME,
	host: process.env.DB_HOST || "localhost",
	port: Number(process.env.DB_PORT || 3306),
	dialect: process.env.DB_DIALECT || "mysql",
	dialectOptions: {
		decimalNumbers: true
	}
};

module.exports = {
	development: databaseConfig,
	test: databaseConfig,
	production: databaseConfig
};
