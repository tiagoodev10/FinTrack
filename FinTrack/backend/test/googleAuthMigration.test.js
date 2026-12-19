const Sequelize = require("sequelize");
const subjectMigration = require("../src/migrations/20261215005000-add-google-subject");
const codesMigration = require("../src/migrations/20261215010000-create-google-auth-codes");

describe("Google OAuth migrations", () => {
	it("adds a unique Google subject for safely linking existing accounts", async () => {
		const queryInterface = {
			addColumn: jest.fn().mockResolvedValue(),
			addIndex: jest.fn().mockResolvedValue()
		};

		await subjectMigration.up(queryInterface, Sequelize);

		expect(queryInterface.addColumn).toHaveBeenCalledWith("users", "google_subject", expect.objectContaining({
			allowNull: true
		}));
		expect(queryInterface.addIndex).toHaveBeenCalledWith("users", ["google_subject"], {
			unique: true,
			name: "uq_users_google_subject"
		});
	});

	it("stores expiring one-time codes linked to existing users", async () => {
		const queryInterface = {
			showAllTables: jest.fn().mockResolvedValue(["users"]),
			createTable: jest.fn().mockResolvedValue(),
			addConstraint: jest.fn().mockResolvedValue(),
			addIndex: jest.fn().mockResolvedValue()
		};

		await codesMigration.up(queryInterface, Sequelize);

		expect(queryInterface.createTable).toHaveBeenCalledWith(
			"google_auth_codes",
			expect.objectContaining({
				token_hash: expect.objectContaining({ unique: true }),
				expires_at: expect.objectContaining({ allowNull: false })
			})
		);
		expect(queryInterface.addConstraint).toHaveBeenCalledWith("google_auth_codes", expect.objectContaining({
			references: { table: "users", field: "id_user" }
		}));
	});
});
