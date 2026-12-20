const { searchSerpApi, searchSerpApiWeb } = require("../src/config/serpapi");

const originalFetch = global.fetch;
const originalSerpApiKey = process.env.SERP_API_KEY;

const restoreEnvironmentValue = (name, value) => {
	if (value === undefined) {
		delete process.env[name];
	} else {
		process.env[name] = value;
	}
};

describe("SerpAPI web search adapter", () => {
	beforeEach(() => {
		process.env.SERP_API_KEY = "serp-test-key";
		global.fetch = jest.fn();
	});

	afterAll(() => {
		global.fetch = originalFetch;
		restoreEnvironmentValue("SERP_API_KEY", originalSerpApiKey);
	});

	it("uses an immersive product page token without sending a query", async () => {
		global.fetch.mockResolvedValue({
			ok: true,
			status: 200,
			statusText: "OK",
			json: jest.fn().mockResolvedValue({ product_results: { stores: [] } })
		});

		await searchSerpApi("", {
			engine: "google_immersive_product",
			pageToken: "immersive-token"
		});

		const requestUrl = new URL(global.fetch.mock.calls[0][0]);
		expect(requestUrl.searchParams.get("engine")).toBe("google_immersive_product");
		expect(requestUrl.searchParams.get("page_token")).toBe("immersive-token");
		expect(requestUrl.searchParams.has("q")).toBe(false);
	});

	it("calls the Google engine and maps organic results to the Google client format", async () => {
		global.fetch.mockResolvedValue({
			ok: true,
			status: 200,
			statusText: "OK",
			json: jest.fn().mockResolvedValue({
				organic_results: [
					{
						title: "Cafe na loja",
						snippet: "Resultado orgânico",
						link: "https://loja.example/cafe"
					},
					{ title: "Segundo resultado" }
				]
			})
		});

		const result = await searchSerpApiWeb("cafe", {
			num: 1,
			start: 2,
			country: "br",
			language: "pt"
		});

		const requestUrl = new URL(global.fetch.mock.calls[0][0]);
		expect(requestUrl.searchParams.get("engine")).toBe("google");
		expect(requestUrl.searchParams.get("q")).toBe("cafe");
		expect(requestUrl.searchParams.get("start")).toBe("2");
		expect(requestUrl.searchParams.get("gl")).toBe("br");
		expect(requestUrl.searchParams.get("hl")).toBe("pt");
		expect(result.items).toEqual([{
			title: "Cafe na loja",
			snippet: "Resultado orgânico",
			link: "https://loja.example/cafe",
			displayLink: "loja.example"
		}]);
	});

	it("surfaces SerpAPI errors rather than returning an empty success response", async () => {
		global.fetch.mockResolvedValue({
			ok: false,
			status: 403,
			statusText: "Forbidden",
			json: jest.fn().mockResolvedValue({ error: "SerpAPI access denied" })
		});

		await expect(searchSerpApiWeb("cafe"))
			.rejects.toThrow("Erro na pesquisa da SerpAPI (403): SerpAPI access denied");
	});
});
