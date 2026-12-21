jest.mock("../src/services/googleService", () => {
	const actualService = jest.requireActual("../src/services/googleService");
	return {
		...actualService,
		searchGoogleProducts: jest.fn()
	};
});

const express = require("express");
const request = require("supertest");
const { searchGoogleProducts } = require("../src/services/googleService");
const searchRoutes = require("../src/routes/SearchRoutes");

const app = express();
app.use("/api/search", searchRoutes);

describe("GET /api/search category filter", () => {
	beforeEach(() => {
		jest.clearAllMocks();
		searchGoogleProducts.mockResolvedValue({
			query: "notebook",
			products: [{ id: "notebook-1", title: "Notebook" }],
			webResults: [],
			warnings: [],
			pagination: { start: 0, hasMore: false }
		});
	});

	it("passes the requested category along with the user's product query", async () => {
		const response = await request(app)
			.get("/api/search")
			.query({ q: "notebook", category: "linha esportiva" });

		expect(response.status).toBe(200);
		expect(response.body.products).toEqual([{ id: "notebook-1", title: "Notebook" }]);
		expect(searchGoogleProducts).toHaveBeenCalledWith("notebook", {
			start: 0,
			category: "linha esportiva"
		});
	});

	it("rejects an empty category without searching", async () => {
		const response = await request(app)
			.get("/api/search")
			.query({ q: "notebook", category: " " });

		expect(response.status).toBe(400);
		expect(searchGoogleProducts).not.toHaveBeenCalled();
	});
});
