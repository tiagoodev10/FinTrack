const SERP_API_URL = "https://serpapi.com/search.json";

/**
 * Consulta a SerpAPI usando uma busca normal (q/start) ou um token de página
 * imersiva (page_token). Retorna o JSON do mecanismo solicitado e propaga
 * erros HTTP ou erros reportados pela própria SerpAPI.
 */
const searchSerpApi = async (
	query,
	{ engine = "google_shopping", start = 0, country, language, pageToken, signal } = {}
) => {
	const normalizedQuery = typeof query === "string" ? query.trim() : "";
	const normalizedPageToken = typeof pageToken === "string" ? pageToken.trim() : "";

	if (!normalizedQuery && !normalizedPageToken) {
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
		api_key: apiKey
	});

	// A página imersiva já identifica a busca pelo token; q, start, gl e hl não se aplicam.
	if (normalizedPageToken) {
		params.set("page_token", normalizedPageToken);
	} else {
		params.set("q", normalizedQuery);
		params.set("start", String(start));
	}

	if (country && !normalizedPageToken) params.set("gl", country);
	if (language && !normalizedPageToken) params.set("hl", language);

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

// Adapta os resultados orgânicos da SerpAPI ao formato consumido pelo cliente Google.
const searchSerpApiWeb = async (
	query,
	{ num = 10, start = 0, country = "br", language = "pt", signal } = {}
) => {
	if (!Number.isInteger(num) || num < 1 || num > 10) {
		throw new RangeError("O número de resultados deve ser um inteiro entre 1 e 10.");
	}

	const data = await searchSerpApi(query, {
		engine: "google",
		start,
		country,
		language,
		signal
	});
	const organicResults = Array.isArray(data.organic_results)
		? data.organic_results.slice(0, num)
		: [];

	return {
		items: organicResults.map((item) => {
			const link = item.link ?? null;
			let displayLink = null;

			if (link) {
				try {
					displayLink = new URL(link).hostname;
				} catch {
					displayLink = null;
				}
			}

			return {
				title: item.title ?? "",
				snippet: item.snippet ?? "",
				link,
				displayLink
			};
		})
	};
};

module.exports = { searchSerpApi, searchSerpApiWeb };
