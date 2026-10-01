const { searchGoogleProducts } = require("../services/googleService");

const search = async (req, res) => {
	const query = req.query.q ?? req.query.query;
	const rawStart = req.query.start ?? "0";

	if (typeof query !== "string" || !query.trim()) {
		return res.status(400).json({ message: "Informe o termo de pesquisa em 'q'." });
	}

	if (typeof rawStart !== "string" || !/^\d+$/.test(rawStart)) {
		return res.status(400).json({ message: "O parâmetro 'start' deve ser um inteiro entre 0 e 90." });
	}

	const start = Number(rawStart);
	if (!Number.isSafeInteger(start) || start > 90) {
		return res.status(400).json({ message: "O parâmetro 'start' deve ser um inteiro entre 0 e 90." });
	}

	try {
		const result = await searchGoogleProducts(query, { start });
		return res.status(200).json(result);
	} catch (error) {
		return res.status(502).json({ message: "Falha ao consultar os provedores de pesquisa." });
	}
};

module.exports = { search };
