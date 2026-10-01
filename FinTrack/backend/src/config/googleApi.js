//chamada da API 
const GOOGLE_CUSTOM_SEARCH_URL = "https://www.googleapis.com/customsearch/v1";

const searchGoogle = async (query, { num = 10, start = 1, signal } = {}) => {
	const normalizedQuery = typeof query === "string" ? query.trim() : "";

	if (!normalizedQuery) {
		throw new Error("A consulta de pesquisa do Google não pode estar vazia.");
	}

	const apiKey = process.env.GOOGLE_API_KEY?.trim();
	const searchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID?.trim();

	if (!apiKey || !searchEngineId) {
		throw new Error(
			"Defina GOOGLE_API_KEY e GOOGLE_SEARCH_ENGINE_ID para usar a pesquisa do Google."
		);
	}

	if (!Number.isInteger(num) || num < 1 || num > 10) {
		throw new RangeError("O número de resultados deve ser um inteiro entre 1 e 10.");
	}

	if (!Number.isInteger(start) || start < 1 || start > 91) {
		throw new RangeError("O início da paginação deve ser um inteiro entre 1 e 91.");
	}

	const url = new URL(GOOGLE_CUSTOM_SEARCH_URL);
	url.search = new URLSearchParams({
		key: apiKey,
		cx: searchEngineId,
		q: normalizedQuery,
		num: String(num),
		start: String(start)
	});

	const response = await fetch(url, { signal });
	const data = await response.json();

	if (!response.ok) {
		const message = data.error?.message || response.statusText || "Erro desconhecido";
		const error = new Error(`Erro na pesquisa do Google (${response.status}): ${message}`);
		error.status = response.status;
		throw error;
	}

	return data;
};

module.exports = { searchGoogle };
