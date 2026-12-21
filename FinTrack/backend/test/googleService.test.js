jest.mock("../src/config/serpapi", () => ({
	searchSerpApi: jest.fn()
}));

jest.mock("../src/config/googleApi", () => ({
	searchGoogle: jest.fn()
}));

const { searchSerpApi } = require("../src/config/serpapi");
const { searchGoogle } = require("../src/config/googleApi");
const { searchGoogleProducts } = require("../src/services/googleService");
const originalFetch = global.fetch;

describe("Google Shopping currency normalization", () => {
	beforeEach(() => {
		searchSerpApi.mockResolvedValue({
			shopping_results: [
				{
					product_id: "usd",
					title: "Product in dollars",
					price: "$10.50",
					extracted_price: 10.5
				},
				{
					product_id: "brl",
					title: "Product in reais",
					price: "R$ 1.234,56",
					extracted_price: 1234.56
				},
				{
					product_id: "usd-code",
					title: "Product with USD metadata",
					price: "10.00",
					currency_code: "USD",
					extracted_price: 10
				},
				{
					product_id: "eur",
					title: "Product in euros",
					price: "€ 10,00",
					extracted_price: 10
				}
			]
		});
		searchGoogle.mockResolvedValue({ items: [] });
		global.fetch = jest.fn().mockResolvedValue({
			ok: true,
			json: jest.fn().mockResolvedValue({
				result: "success",
				rates: { BRL: 5.2 }
			})
		});
	});

	afterAll(() => {
		global.fetch = originalFetch;
	});

	it("converts USD prices to BRL and does not expose other currencies", async () => {
		const result = await searchGoogleProducts("produto");
		const usdProduct = result.products.find((product) => product.id === "usd");
		const brlProduct = result.products.find((product) => product.id === "brl");
		const usdCodeProduct = result.products.find((product) => product.id === "usd-code");
		const eurProduct = result.products.find((product) => product.id === "eur");

		expect(usdProduct).toEqual(expect.objectContaining({
			price: expect.stringMatching(/^R\$\s*54,60$/),
			priceValue: 54.6,
			currency: "BRL",
			isInternational: true
		}));
		expect(brlProduct).toEqual(expect.objectContaining({
			price: expect.stringMatching(/^R\$\s*1\.234,56$/),
			priceValue: 1234.56,
			currency: "BRL",
			isInternational: false
		}));
		expect(usdCodeProduct).toEqual(expect.objectContaining({
			price: expect.stringMatching(/^R\$\s*52,00$/),
			priceValue: 52,
			currency: "BRL",
			isInternational: true
		}));
		expect(eurProduct).toEqual(expect.objectContaining({
			price: null,
			priceValue: null,
			currency: "BRL",
			isInternational: true
		}));
		expect(global.fetch).toHaveBeenCalledTimes(1);
	});

	it("replaces a Google product link with the matched retailer product and homepage links", async () => {
		searchSerpApi.mockResolvedValueOnce({
			shopping_results: [{
				product_id: "book",
				title: "Livro",
				source: "Sebo Exemplo",
				price: "R$ 30,00",
				extracted_price: 30,
				product_link: "https://www.google.com/search?ibp=oshop",
				immersive_product_page_token: "book-token"
			}]
		});
		searchSerpApi.mockResolvedValueOnce({
			product_results: {
				stores: [{
					name: "Sebo Exemplo",
					link: "https://www.sebo.example/produtos/livro"
				}]
			}
		});

		const result = await searchGoogleProducts("livro");

		expect(result.products[0]).toEqual(expect.objectContaining({
			url: "https://www.sebo.example/produtos/livro",
			storeUrl: "https://www.sebo.example"
		}));
		expect(searchSerpApi).toHaveBeenLastCalledWith("", expect.objectContaining({
			engine: "google_immersive_product",
			pageToken: "book-token"
		}));
	});

	it("does not return Google links when no matching seller link is found", async () => {
		searchSerpApi.mockResolvedValueOnce({
			shopping_results: [{
				product_id: "unsafe-link",
				title: "Produto",
				source: "Loja desconhecida",
				product_link: "https://www.google.com/search?ibp=oshop",
				immersive_product_page_token: "unknown-token"
			}]
		});
		searchSerpApi.mockResolvedValueOnce({
			product_results: {
				stores: [{
					name: "Outra loja",
					link: "https://outra-loja.example/produto"
				}]
			}
		});

		const result = await searchGoogleProducts("produto");

		expect(result.products[0]).toEqual(expect.objectContaining({
			url: null,
			storeUrl: null
		}));
	});

	it("preserves direct retailer product links when they are not Google links", async () => {
		searchSerpApi.mockResolvedValueOnce({
			shopping_results: [{
				product_id: "direct-link",
				title: "Produto",
				source: "Loja Exemplo",
				product_link: "https://www.loja.example/produto"
			}]
		});

		const result = await searchGoogleProducts("produto");

		expect(result.products[0]).toEqual(expect.objectContaining({
			url: "https://www.loja.example/produto",
			storeUrl: "https://www.loja.example"
		}));
	});

	it("does not expose a Google URL returned among seller links", async () => {
		searchSerpApi.mockResolvedValueOnce({
			shopping_results: [{
				product_id: "google-seller-link",
				title: "Produto",
				source: "Loja Exemplo",
				product_link: "https://www.google.com/search?ibp=oshop",
				immersive_product_page_token: "google-link-token"
			}]
		});
		searchSerpApi.mockResolvedValueOnce({
			product_results: {
				stores: [{
					name: "Loja Exemplo",
					link: "https://www.google.com/url?q=https%3A%2F%2Fwww.loja.example%2Fproduto"
				}]
			}
		});

		const result = await searchGoogleProducts("produto");

		expect(result.products[0]).toEqual(expect.objectContaining({
			url: null,
			storeUrl: null
		}));
	});

	it("adds the requested category to both provider searches without locally classifying results", async () => {
		searchSerpApi.mockResolvedValueOnce({
			shopping_results: [
				{ product_id: "phone", title: "Smartphone Android", price: "R$ 900,00", extracted_price: 900 },
				{ product_id: "laptop", title: "Model T14", product_category: "Electronics > Computers", price: "R$ 4.000,00", extracted_price: 4000 },
				{ product_id: "coffee", title: "Café em grãos", price: "R$ 30,00", extracted_price: 30 }
			]
		});
		searchGoogle.mockResolvedValueOnce({
			items: [
				{ title: "Notebook em oferta", snippet: "Tecnologia para o dia a dia" },
				{ title: "Café especial", snippet: "Alimentos selecionados" }
			]
		});

		const result = await searchGoogleProducts("oferta", { category: "tecnologia e computadores" });

		expect(searchSerpApi).toHaveBeenCalledWith("oferta tecnologia e computadores", expect.any(Object));
		expect(searchGoogle).toHaveBeenCalledWith("oferta tecnologia e computadores", expect.any(Object));
		expect(result.products.map((product) => product.id)).toEqual(["phone", "laptop", "coffee"]);
		expect(result.webResults.map((item) => item.title)).toEqual(["Notebook em oferta", "Café especial"]);
	});
});
