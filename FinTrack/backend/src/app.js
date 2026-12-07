const cors = require("cors");
const express = require("express");
const routes = require("./routes");
const logger = require("./utils/logger");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
	const startedAt = process.hrtime.bigint();

	res.on("finish", () => {
		const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
		const details = {
			method: req.method,
			path: req.originalUrl,
			statusCode: res.statusCode,
			durationMs: Number(durationMs.toFixed(2))
		};

		if (res.statusCode >= 500) {
			logger.error("Requisição concluída com erro", details);
		} else if (res.statusCode >= 400) {
			logger.warn("Requisição rejeitada", details);
		} else {
			logger.info("Requisição concluída", details);
		}
	});

	next();
});
app.use("/api", routes);

app.get("/", (req, res) => res.send("Bem-vindo ao FinTrack API!"));
app.get("/health", (req, res) => res.status(200).json({ status: "UP" }));

app.use((req, res) => {
	logger.warn("Endpoint não encontrado", { method: req.method, path: req.originalUrl });
	return res.status(404).json({ message: "Endpoint não encontrado." });
});
app.use((error, req, res, next) => {
	logger.error("Erro não tratado no servidor", error);
	return res.status(500).json({ message: "Erro interno do servidor." });
});

module.exports = app;
