const Sequelize = require("sequelize");
const migration = require("../src/migrations/20261207000000-create-fintrack-tables");

const tableNames = [
	"users",
	"products",
	"stores",
	"product_offers",
	"price_history",
	"searches",
	"favorites"
];

const createQueryInterface = (existingTables = []) => ({
	showAllTables: jest.fn().mockResolvedValue(existingTables),
	describeTable: jest.fn((table) => Promise.resolve({
		users: { id_user: { type: "BIGINT(20) UNSIGNED" } },
		products: {
			created_at: { type: "DATETIME" },
			updated_at: { type: "DATETIME" }
		},
		product_offers: { url: { type: "VARCHAR(2048)" } }
	}[table])),
	createTable: jest.fn().mockResolvedValue(),
	addConstraint: jest.fn().mockResolvedValue(),
	addIndex: jest.fn().mockResolvedValue(),
	sequelize: { query: jest.fn().mockResolvedValue() }
});

describe("initial schema migration", () => {
	it("adopts a database that already contains the provided schema", async () => {
		const queryInterface = createQueryInterface(tableNames);

		await migration.up(queryInterface, Sequelize);

		expect(queryInterface.createTable).not.toHaveBeenCalled();
	});

	it("stops instead of creating tables over a partial schema", async () => {
		const queryInterface = createQueryInterface(["users", "products"]);

		await expect(migration.up(queryInterface, Sequelize))
			.rejects.toThrow("Schema parcial detectado");
		expect(queryInterface.createTable).not.toHaveBeenCalled();
	});

	it("creates product and offer columns according to the SQL schema", async () => {
		const queryInterface = createQueryInterface();

		await migration.up(queryInterface, Sequelize);

		const productTable = queryInterface.createTable.mock.calls.find(([name]) => name === "products")[1];
		const offersTable = queryInterface.createTable.mock.calls.find(([name]) => name === "product_offers")[1];
		expect(productTable.price).toBeUndefined();
		expect(productTable.created_at).toBeDefined();
		expect(offersTable.url.type.toString()).toContain("2048");
	});
});
