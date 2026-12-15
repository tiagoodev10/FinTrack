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
});
