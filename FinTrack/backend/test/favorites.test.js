process.env.JWT_SECRET = "test-only-secret";

jest.mock("../src/config/database", () => ({
	models: {
		User: {
			findOne: jest.fn(),
			create: jest.fn()
		},
		Product: {
			findOne: jest.fn(),
			create: jest.fn()
		},
		FavoriteProduct: {
			findAll: jest.fn(),
			findOrCreate: jest.fn()
		}
	}
}));

const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const { models } = require("../src/config/database");

describe("favorites API", () => {
	beforeEach(() => {
		jest.clearAllMocks();
	});

	it("requires an authenticated account", async () => {
		const response = await request(app).get("/api/favorites");

		expect(response.status).toBe(401);
		expect(models.FavoriteProduct.findAll).not.toHaveBeenCalled();
	});

	it("creates an account-scoped favorite and lists it for that account", async () => {
		models.User.findOne.mockResolvedValue(null);
		models.User.create.mockResolvedValue({
			id_user: 12,
			name_user: "Ana",
			email: "ana@example.com"
		});
		models.Product.findOne.mockResolvedValue(null);
		models.Product.create.mockResolvedValue({
			id_prod: 34,
			name_products: "Café"
		});
		const favorite = {
			id: 56,
			id_user: 12,
			id_prod: 34,
			product: { id_prod: 34, name_products: "Café", price: "21.49" },
			reload: jest.fn().mockResolvedValue(undefined)
		};
		models.FavoriteProduct.findOrCreate.mockResolvedValue([favorite, true]);
		models.FavoriteProduct.findAll.mockResolvedValue([favorite]);

		const registration = await request(app)
			.post("/api/auth/register")
			.send({ name: "Ana", email: "ANA@example.com", password: "password123" });
		expect(registration.status).toBe(201);
		const authorization = `Bearer ${registration.body.token}`;

		const created = await request(app)
			.post("/api/favorites")
			.set("Authorization", authorization)
			.send({ productName: "Café" });
		expect(created.status).toBe(201);
		expect(models.FavoriteProduct.findOrCreate).toHaveBeenCalledWith(
			expect.objectContaining({
				where: { id_user: 12, id_prod: 34 }
			})
		);

		const listed = await request(app)
			.get("/api/favorites")
			.set("Authorization", authorization);
		expect(listed.status).toBe(200);
		expect(models.FavoriteProduct.findAll.mock.calls[0][0].where).toEqual({ id_user: 12 });
	});

	it("rejects incomplete favorite data", async () => {
		const token = jwt.sign({ id_user: 12 }, process.env.JWT_SECRET);
		const response = await request(app)
			.post("/api/favorites")
			.set("Authorization", `Bearer ${token}`)
			.send({ productName: "" });

		expect(response.status).toBe(400);
	});
});
