const SERP_API_URL = "https://serpapi.com/search.json";

const searchSerpApi = async (
	query,
	{ engine = "google_shopping", start = 0, country, language, signal } = {}
) => {
	const normalizedQuery = typeof query === "string" ? query.trim() : "";

	if (!normalizedQuery) {
		throw new Error("A consulta de pesquisa não pode estar vazia.");
	}

	const apiKey = process.env.SERP_API_KEY?.trim();

	if (!apiKey) {
		throw new Error("Defina SERP_API_KEY para usar a pesquisa da SerpAPI.");
	}

	if (typeof engine !== "string" || !engine.trim()) {
		throw new TypeError("O mecanismo de pesquisa deve ser informado.");
	}

	if (!Number.isInteger(start) || start < 0) {
		throw new RangeError("O início da paginação deve ser um inteiro maior ou igual a zero.");
	}

	const params = new URLSearchParams({
		engine: engine.trim(),
		q: normalizedQuery,
		api_key: apiKey,
		start: String(start)
	});

	if (country) params.set("gl", country);
	if (language) params.set("hl", language);

	const response = await fetch(`${SERP_API_URL}?${params}`, { signal });
	const data = await response.json();

	if (!response.ok || data.error) {
		const message = data.error || response.statusText || "Erro desconhecido";
		const error = new Error(`Erro na pesquisa da SerpAPI (${response.status}): ${message}`);
		error.status = response.status;
		throw error;
	}

	return data;
};

module.exports = { searchSerpApi };
