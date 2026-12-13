const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const app = require("./app");
const { sequelize } = require("./config/database");
const logger = require("./utils/logger");

const port = Number(process.env.PORT || 3000);

sequelize.authenticate()
	.then(() => {
		logger.info("Conexão com o banco de dados estabelecida");
		app.listen(port, () => {
			logger.info("Servidor iniciado", { port, url: `http://localhost:${port}` });
		});
	})
	.catch((error) => {
		logger.error("Não foi possível conectar ao banco de dados", error);
		process.exitCode = 1;
	});
