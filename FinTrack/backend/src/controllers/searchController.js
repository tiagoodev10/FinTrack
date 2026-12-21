const { searchGoogleProducts } = require("../services/googleService");
const logger = require("../utils/logger");

// Valida a consulta e a paginação antes de encaminhar a busca aos provedores.
const search = async (req, res) => {
	const query = req.query.q ?? req.query.query;
	const rawStart = req.query.start ?? "0";
	const rawCategory = req.query.category;
	const category = typeof rawCategory === "string" ? rawCategory.trim() : rawCategory;

	if (typeof query !== "string" || !query.trim()) {
		return res.status(400).json({ message: "Informe o termo de pesquisa em 'q'." });
	}

	if (rawCategory !== undefined
		&& (typeof rawCategory !== "string" || !category || category.length > 120)) {
		return res.status(400).json({ message: "Informe uma categoria válida para a pesquisa." });
	}

	if (typeof rawStart !== "string" || !/^\d+$/.test(rawStart)) {
		return res.status(400).json({ message: "O parâmetro 'start' deve ser um inteiro entre 0 e 90." });
	}

	const start = Number(rawStart);
	if (!Number.isSafeInteger(start) || start > 90) {
		return res.status(400).json({ message: "O parâmetro 'start' deve ser um inteiro entre 0 e 90." });
	}

	try {
		const result = await searchGoogleProducts(query, { start, category });
		logger.info("Pesquisa realizada", {
			query,
			category: category ?? null,
			start,
			productCount: result.products.length,
			webResultCount: result.webResults.length,
			warningCount: result.warnings.length
		});
		return res.status(200).json(result);
	} catch (error) {
		logger.error("Falha ao consultar os provedores de pesquisa", error);
		return res.status(502).json({ message: "Falha ao consultar os provedores de pesquisa." });
	}
};

module.exports = { search };
