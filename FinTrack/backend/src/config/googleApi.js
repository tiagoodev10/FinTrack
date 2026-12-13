//chamada da API 
const GOOGLE_CUSTOM_SEARCH_URL = "https://www.googleapis.com/customsearch/v1";
const { searchSerpApiWeb } = require("./serpapi");

const validateSearch = (query, { num, start }) => {
	const normalizedQuery = typeof query === "string" ? query.trim() : "";

	if (!normalizedQuery) {
		throw new Error("A consulta de pesquisa do Google não pode estar vazia.");
	}

	if (!Number.isInteger(num) || num < 1 || num > 10) {
		throw new RangeError("O número de resultados deve ser um inteiro entre 1 e 10.");
	}

	if (!Number.isInteger(start) || start < 1 || start > 91) {
		throw new RangeError("O início da paginação deve ser um inteiro entre 1 e 91.");
	}

	return normalizedQuery;
};

const searchGoogleCustomSearch = async (query, { num, start, signal }) => {
	const apiKey = process.env.GOOGLE_API_KEY?.trim();
	const searchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID?.trim();

	if (!apiKey || !searchEngineId) {
		throw new Error("Defina GOOGLE_API_KEY e GOOGLE_SEARCH_ENGINE_ID para usar a pesquisa do Google.");
	}

	const url = new URL(GOOGLE_CUSTOM_SEARCH_URL);
	url.search = new URLSearchParams({
		key: apiKey,
		cx: searchEngineId,
		q: query,
		num: String(num),
		start: String(start)
	});

	const response = await fetch(url, { signal });
	const data = await response.json();

	if (!response.ok || data.error) {
		const message = data.error?.message || response.statusText || "Erro desconhecido";
		const error = new Error(`Erro na pesquisa do Google (${response.status}): ${message}`);
		error.status = response.status;
		throw error;
	}

	return data;
};

const searchGoogle = async (query, { num = 10, start = 1, signal } = {}) => {
	const normalizedQuery = validateSearch(query, { num, start });

	try {
		return await searchGoogleCustomSearch(normalizedQuery, { num, start, signal });
	} catch (googleError) {
		if (signal?.aborted) {
			throw googleError;
		}

		try {
			// A estratégia de fallback e a normalização pertencem ao módulo da SerpAPI.
			return await searchSerpApiWeb(normalizedQuery, {
				num,
				start: start - 1,
				country: "br",
				language: "pt",
				signal
			});
		} catch (serpError) {
			throw new AggregateError(
				[googleError, serpError],
				"Falha na pesquisa do Google e no fallback da SerpAPI."
			);
		}
	}
};

module.exports = { searchGoogle };
