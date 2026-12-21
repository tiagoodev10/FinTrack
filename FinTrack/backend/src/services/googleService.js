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

/**
 * Gera uma chave simples para comparar nomes de lojas entre Google Shopping e
 * a resposta de lojas da página imersiva, ignorando diferenças de formatação.
 */
const normalizeStoreName = (storeName) => (
	typeof storeName === "string"
		? storeName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "")
		: ""
);

/**
 * Aceita apenas URLs HTTP(S) de vendedores e rejeita endereços do Google ou
 * da SerpAPI, que são páginas intermediárias e não links oficiais da loja.
 * Retorna null quando a URL não pode ser usada como destino direto.
 */
const getMerchantUrl = (value) => {
	if (typeof value !== "string") return null;

	try {
		const url = new URL(value);
		const hostname = url.hostname.toLowerCase();
		const isGoogleHost = /(^|\.)google[a-z0-9-]*\.[a-z]{2,}(?:\.[a-z]{2,})?$/.test(hostname);
		const isSerpApiHost = hostname === "serpapi.com" || hostname.endsWith(".serpapi.com");
		return ["http:", "https:"].includes(url.protocol) && !isGoogleHost && !isSerpApiHost
			? url.toString()
			: null;
	} catch {
		return null;
	}
};

/**
 * Obtém o token usado pela API google_immersive_product. A resposta do
 * Google Shopping pode fornecer o token diretamente ou dentro de uma URL
 * pronta da SerpAPI.
 */
const getImmersivePageToken = (item) => {
	if (typeof item.immersive_product_page_token === "string" && item.immersive_product_page_token.trim()) {
		return item.immersive_product_page_token.trim();
	}

	if (typeof item.serpapi_immersive_product_api !== "string") return null;

	try {
		return new URL(item.serpapi_immersive_product_api).searchParams.get("page_token");
	} catch {
		return null;
	}
};

/**
 * Busca as ofertas da página imersiva e retorna o link direto da loja que
 * corresponde ao campo `source` do resultado do Shopping. Sem token, loja
 * correspondente ou URL externa válida, retorna null.
 */
const findStoreProductUrl = async (item, { country, language, signal }) => {
	const pageToken = getImmersivePageToken(item);
	const storeName = normalizeStoreName(item.source);
	if (!pageToken || !storeName) return null;

	const data = await searchSerpApi("", {
		engine: "google_immersive_product",
		pageToken,
		country,
		language,
		signal
	});
	const stores = Array.isArray(data.product_results?.stores) ? data.product_results.stores : [];
	const matchedStore = stores.find((store) => normalizeStoreName(store.name) === storeName);
	return getMerchantUrl(matchedStore?.link);
};

/**
 * Deriva a página inicial da loja a partir do link direto do produto já
 * validado. O link completo do produto continua sendo mantido separadamente.
 */
const getStoreHomepageUrl = (productUrl) => {
	if (!productUrl) return null;
	return new URL(productUrl).origin;
};

/**
 * Executa o enriquecimento de vários resultados com um limite de operações
 * simultâneas. Os resultados permanecem na mesma posição dos itens de entrada.
 */
const mapWithConcurrency = async (items, concurrency, callback) => {
	const results = new Array(items.length);
	let nextIndex = 0;
	const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
		while (nextIndex < items.length) {
			const index = nextIndex++;
			results[index] = await callback(items[index]);
		}
	});
	await Promise.all(workers);
	return results;
};

/**
 * Converte um item do Google Shopping para o formato da API da aplicação.
 * `productUrl` e `storeUrl` são recebidos já validados para não expor links
 * intermediários do Google como destino de compra.
 */
const normalizeProduct = (item, usdToBrlRate, productUrl, storeUrl) => {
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
		url: productUrl,
		storeUrl,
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

/**
 * Pesquisa produtos no Google Shopping e resultados web em paralelo, depois
 * enriquece cada oferta com o link do vendedor. Falhas ao buscar um link de
 * loja geram um aviso, mas não descartam o restante dos resultados.
 */
const searchGoogleProducts = async (
	query,
	{ start = 0, country = "br", language = "pt", signal, category } = {}
) => {
	const normalizedQuery = typeof query === "string" ? query.trim() : "";
	const normalizedCategory = typeof category === "string" ? category.trim() : "";

	if (!normalizedQuery) {
		throw new Error("A consulta de pesquisa não pode estar vazia.");
	}
	if (category !== undefined && typeof category !== "string") {
		throw new TypeError("A categoria de pesquisa deve ser um texto.");
	}
	const providerQuery = normalizedCategory
		? `${normalizedQuery} ${normalizedCategory}`
		: normalizedQuery;

	const [shoppingResult, webResult] = await Promise.allSettled([
		searchSerpApi(providerQuery, {
			engine: "google_shopping",
			start,
			country,
			language,
			signal
		}),
		searchGoogle(providerQuery, {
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
	const storeUrlResults = await mapWithConcurrency(shoppingResults, 4, async (item) => {
		try {
			return { storeProductUrl: await findStoreProductUrl(item, { country, language, signal }) };
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			return {
				storeProductUrl: null,
				warning: {
					source: "store_links",
					message: `Não foi possível buscar o link da loja para "${item.title ?? "produto"}": ${message}`
				}
			};
		}
	});
	warnings.push(...storeUrlResults.flatMap((result) => result.warning ? [result.warning] : []));

	return {
		query: normalizedQuery,
		products: shoppingResults.map((item, index) => {
			const storeProductUrl = storeUrlResults[index].storeProductUrl;
			// Prefere o link do vendedor; só recorre ao link do Shopping se também for direto.
			const productUrl = storeProductUrl ?? getMerchantUrl(item.product_link ?? item.link);
			return normalizeProduct(item, usdToBrlRate, productUrl, getStoreHomepageUrl(productUrl));
		}),
		webResults: webResults.map(normalizeWebResult),
		warnings,
		pagination: {
			start,
			hasMore: Boolean(shoppingData.serpapi_pagination?.next)
		}
	};
};

module.exports = { searchGoogleProducts };
