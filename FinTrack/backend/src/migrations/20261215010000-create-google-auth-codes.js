"use strict";

module.exports = {
	async up(queryInterface, Sequelize) {
		const existingTables = new Set((await queryInterface.showAllTables()).map((table) =>
			(typeof table === "string" ? table : table.tableName).toLowerCase()
		));

		if (!existingTables.has("google_auth_codes")) {
			await queryInterface.createTable("google_auth_codes", {
				id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
				id_user: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
				token_hash: { type: Sequelize.STRING(64), allowNull: false, unique: true },
				expires_at: { type: Sequelize.DATE, allowNull: false },
				created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
				updated_at: {
					type: Sequelize.DATE,
					allowNull: false,
					defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
					onUpdate: "CURRENT_TIMESTAMP"
				}
			});
			await queryInterface.addConstraint("google_auth_codes", {
				fields: ["id_user"],
				type: "foreign key",
				name: "fk_google_auth_codes_user",
				references: { table: "users", field: "id_user" },
				onDelete: "CASCADE",
				onUpdate: "CASCADE"
			});
			await queryInterface.addIndex("google_auth_codes", ["expires_at"], { name: "idx_google_auth_codes_expiration" });
		}
	},

	async down(queryInterface) {
		await queryInterface.dropTable("google_auth_codes");
	}
};
