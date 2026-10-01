const { searchSerpApi } = require("../config/serpapi");
const { searchGoogle } = require("../config/googleApi");

const normalizeProduct = (item) => {
	const extractedPrice = item.extracted_price;
	const priceValue = extractedPrice == null ? null : Number(extractedPrice);

	return {
		id: item.product_id ?? item.position ?? null,
		title: item.title ?? "",
		price: item.price ?? null,
		priceValue: Number.isFinite(priceValue) ? priceValue : null,
		store: item.source ?? null,
		url: item.product_link ?? item.link ?? null,
		imageUrl: item.thumbnail ?? null,
		rating: item.rating ?? null,
		reviews: item.reviews ?? null,
		delivery: item.delivery ?? null
	};
};

const normalizeWebResult = (item) => ({
	title: item.title ?? "",
	snippet: item.snippet ?? "",
	url: item.link ?? null,
	domain: item.displayLink ?? null
});

const searchGoogleProducts = async (
	query,
	{ start = 0, country = "br", language = "pt", signal } = {}
) => {
	const normalizedQuery = typeof query === "string" ? query.trim() : "";

	if (!normalizedQuery) {
		throw new Error("A consulta de pesquisa não pode estar vazia.");
	}

	const [shoppingResult, webResult] = await Promise.allSettled([
		searchSerpApi(normalizedQuery, {
			engine: "google_shopping",
			start,
			country,
			language,
			signal
		}),
		searchGoogle(normalizedQuery, {
			num: 10,
			start: start + 1,
			signal
		})
	]);
	const warnings = [];

	if (shoppingResult.status === "rejected") {
		warnings.push({ source: "google_shopping", message: shoppingResult.reason.message });
	}
	if (webResult.status === "rejected") {
		warnings.push({ source: "google_custom_search", message: webResult.reason.message });
	}
	if (warnings.length === 2) {
		const error = new Error("Não foi possível pesquisar em nenhuma fonte do Google.");
		error.causes = warnings;
		throw error;
	}

	const shoppingData = shoppingResult.status === "fulfilled" ? shoppingResult.value : {};
	const webData = webResult.status === "fulfilled" ? webResult.value : {};
	const shoppingResults = Array.isArray(shoppingData.shopping_results)
		? shoppingData.shopping_results
		: [];
	const webResults = Array.isArray(webData.items) ? webData.items : [];

	return {
		query: normalizedQuery,
		products: shoppingResults.map(normalizeProduct),
		webResults: webResults.map(normalizeWebResult),
		warnings,
		pagination: {
			start,
			hasMore: Boolean(shoppingData.serpapi_pagination?.next)
		}
	};
};

module.exports = { searchGoogleProducts };
