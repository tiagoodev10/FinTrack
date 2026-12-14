const { searchSerpApi } = require("../config/serpapi");
const { searchGoogle } = require("../config/googleApi");

const USD_TO_BRL_URL = "https://open.er-api.com/v6/latest/USD";
const USD_TO_BRL_CACHE_MS = 60 * 60 * 1000;
let cachedUsdToBrlRate;
let cachedUsdToBrlAt = 0;

const parsePrice = (price) => {
	if (typeof price !== "string") return null;
	const amount = price.replace(/[^\d,.-]/g, "");
	if (!amount) return null;

	const lastComma = amount.lastIndexOf(",");
	const lastDot = amount.lastIndexOf(".");
	let decimalSeparator = lastComma > lastDot ? "," : ".";
	const lastSeparator = Math.max(lastComma, lastDot);
	if (lastSeparator !== -1 && amount.length - lastSeparator - 1 === 3 && (lastComma === -1 || lastDot === -1)) {
		decimalSeparator = "";
	}
	const decimalIndex = decimalSeparator ? amount.lastIndexOf(decimalSeparator) : -1;
	const normalized = amount.replace(/[,.]/g, (separator, index) => (
		separator === decimalSeparator && index === decimalIndex ? "." : ""
	));
	const value = Number(normalized);
	return Number.isFinite(value) ? value : null;
};

const getUsdToBrlRate = async () => {
	if (cachedUsdToBrlRate && Date.now() - cachedUsdToBrlAt < USD_TO_BRL_CACHE_MS) {
		return cachedUsdToBrlRate;
	}

	const response = await fetch(USD_TO_BRL_URL);
	if (!response.ok) {
		throw new Error(`Não foi possível obter a cotação USD/BRL (${response.status}).`);
	}

	const data = await response.json();
	const rate = Number(data?.rates?.BRL);
	if (data?.result !== "success" || !Number.isFinite(rate) || rate <= 0) {
		throw new Error("A cotação USD/BRL recebida é inválida.");
	}

	cachedUsdToBrlRate = rate;
	cachedUsdToBrlAt = Date.now();
	return rate;
};

const getProductPrice = (item) => {
	const price = typeof item.price === "string" ? item.price : "";
	const suppliedCurrency = [item.currency, item.currency_code, item.price_currency]
		.find((value) => typeof value === "string" && value.trim());
	const currencyCode = (suppliedCurrency ?? price.match(/\b([A-Z]{3})\b/i)?.[1] ?? "")
		.trim()
		.toUpperCase();
	const isUsd = currencyCode === "USD"
		|| /(?:\bUSD\b|US\s?\$|(?:^|[\s(])\$(?=\s*\d))/i.test(price);
	const extractedPrice = item.extracted_price == null ? null : Number(item.extracted_price);
	const priceValue = Number.isFinite(extractedPrice) ? extractedPrice : parsePrice(price);
	const hasOtherCurrency = /(?:€|£|¥|\b(?:C|A|CA|AU|NZ|HK|SG)\$)/i.test(price)
		|| (currencyCode !== "" && !["BRL", "USD"].includes(currencyCode));

	return {
		priceValue: isUsd || !hasOtherCurrency ? priceValue : null,
		isUsd,
		isInternational: isUsd || hasOtherCurrency
	};
};

const formatBrlPrice = (value) => new Intl.NumberFormat("pt-BR", {
	style: "currency",
	currency: "BRL"
}).format(value);

const normalizeProduct = (item, usdToBrlRate) => {
	const { priceValue, isUsd, isInternational } = getProductPrice(item);
	const convertedPrice = isUsd && priceValue !== null ? priceValue * usdToBrlRate : priceValue;

	return {
		id: item.product_id ?? item.position ?? null,
		title: item.title ?? "",
		price: convertedPrice === null ? null : formatBrlPrice(convertedPrice),
		priceValue: convertedPrice,
		currency: "BRL",
		isInternational,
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
		warnings.push({ source: "web_search", message: webResult.reason.message });
	}
	if (warnings.length === 2) {
		const error = new Error("Não foi possível pesquisar em nenhuma fonte disponível.");
		error.causes = warnings;
		throw error;
	}

	const shoppingData = shoppingResult.status === "fulfilled" ? shoppingResult.value : {};
	const webData = webResult.status === "fulfilled" ? webResult.value : {};
	const shoppingResults = Array.isArray(shoppingData.shopping_results)
		? shoppingData.shopping_results
		: [];
	const webResults = Array.isArray(webData.items) ? webData.items : [];
	const hasUsdPrices = shoppingResults.some((item) => getProductPrice(item).isUsd);
	const usdToBrlRate = hasUsdPrices ? await getUsdToBrlRate() : 1;

	return {
		query: normalizedQuery,
		products: shoppingResults.map((item) => normalizeProduct(item, usdToBrlRate)),
		webResults: webResults.map(normalizeWebResult),
		warnings,
		pagination: {
			start,
			hasMore: Boolean(shoppingData.serpapi_pagination?.next)
		}
	};
};

module.exports = { searchGoogleProducts };
