jest.mock("../src/config/serpapi", () => ({
	searchSerpApiWeb: jest.fn()
}));

const { searchSerpApiWeb } = require("../src/config/serpapi");
const { searchGoogle } = require("../src/config/googleApi");

const originalFetch = global.fetch;
const originalGoogleApiKey = process.env.GOOGLE_API_KEY;
const originalSearchEngineId = process.env.GOOGLE_SEARCH_ENGINE_ID;

const restoreEnvironmentValue = (name, value) => {
	if (value === undefined) {
		delete process.env[name];
	} else {
		process.env[name] = value;
	}
};

const googleResponse = (body, status = 200) => ({
	ok: status >= 200 && status < 300,
	status,
	statusText: status === 200 ? "OK" : "Forbidden",
	json: jest.fn().mockResolvedValue(body)
});

describe("Google web search fallback", () => {
	beforeEach(() => {
		process.env.GOOGLE_API_KEY = "google-test-key";
		process.env.GOOGLE_SEARCH_ENGINE_ID = "google-test-engine";
		global.fetch = jest.fn();
		searchSerpApiWeb.mockReset();
	});

	afterAll(() => {
		global.fetch = originalFetch;
		restoreEnvironmentValue("GOOGLE_API_KEY", originalGoogleApiKey);
		restoreEnvironmentValue("GOOGLE_SEARCH_ENGINE_ID", originalSearchEngineId);
	});

	it("returns Google results without calling SerpAPI when Google succeeds", async () => {
		const googleData = { items: [{ title: "Google result" }] };
		global.fetch.mockResolvedValue(googleResponse(googleData));

		await expect(searchGoogle("cafe")).resolves.toEqual(googleData);
		expect(searchSerpApiWeb).not.toHaveBeenCalled();
	});

	it("uses SerpAPI when Google returns an error and normalizes organic results", async () => {
		global.fetch.mockResolvedValue(googleResponse({
			error: { message: "Custom Search access denied" }
		}, 403));
		searchSerpApiWeb.mockResolvedValue({
			items: [{
				title: "Cafe no Brasil",
				snippet: "Oferta encontrada",
				link: "https://loja.example/produto",
				displayLink: "loja.example"
			}]
		});
		const signal = new AbortController().signal;

		const result = await searchGoogle(" cafe ", { num: 3, start: 2, signal });

		expect(searchSerpApiWeb).toHaveBeenCalledWith("cafe", {
			num: 3,
			start: 1,
			country: "br",
			language: "pt",
			signal
		});
		expect(result.items).toEqual([{
			title: "Cafe no Brasil",
			snippet: "Oferta encontrada",
			link: "https://loja.example/produto",
			displayLink: "loja.example"
		}]);
	});

	it("uses SerpAPI when Google credentials are missing", async () => {
		delete process.env.GOOGLE_API_KEY;
		delete process.env.GOOGLE_SEARCH_ENGINE_ID;
		searchSerpApiWeb.mockResolvedValue({ items: [] });

		await expect(searchGoogle("arroz")).resolves.toEqual({ items: [] });
		expect(global.fetch).not.toHaveBeenCalled();
		expect(searchSerpApiWeb).toHaveBeenCalledWith("arroz", expect.objectContaining({
			num: 10,
			start: 0
		}));
	});

	it("reports both provider errors when Google and SerpAPI fail", async () => {
		const googleError = { message: "Google unavailable" };
		const serpError = new Error("SerpAPI unavailable");
		global.fetch.mockRejectedValue(googleError);
		searchSerpApiWeb.mockRejectedValue(serpError);

		await expect(searchGoogle("feijao"))
			.rejects.toThrow("Falha na pesquisa do Google e no fallback da SerpAPI.");
	});
});
