"use strict";

module.exports = {
	async up(queryInterface, Sequelize) {
		const existingTables = new Set((await queryInterface.showAllTables()).map((table) =>
			(typeof table === "string" ? table : table.tableName).toLowerCase()
		));

		if (!existingTables.has("users")) {
			await queryInterface.createTable("users", {
				id_user: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
				name_user: { type: Sequelize.STRING(120), allowNull: false },
				email: { type: Sequelize.STRING(255), allowNull: false, unique: true },
				password_hash: { type: Sequelize.STRING(255), allowNull: false },
				created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
				updated_at: {
					type: Sequelize.DATE,
					allowNull: false,
					defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
					onUpdate: "CURRENT_TIMESTAMP"
				}
			});
		}

		if (!existingTables.has("refresh_tokens")) {
			await queryInterface.createTable("refresh_tokens", {
				id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true, allowNull: false },
				id_user: { type: Sequelize.BIGINT.UNSIGNED, allowNull: false },
				token_hash: { type: Sequelize.STRING(64), allowNull: false, unique: true },
				expires_at: { type: Sequelize.DATE, allowNull: false },
				revoked_at: { type: Sequelize.DATE, allowNull: true },
				created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
				updated_at: {
					type: Sequelize.DATE,
					allowNull: false,
					defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
					onUpdate: "CURRENT_TIMESTAMP"
				}
			});
			await queryInterface.addConstraint("refresh_tokens", {
				fields: ["id_user"],
				type: "foreign key",
				name: "fk_refresh_tokens_user",
				references: { table: "users", field: "id_user" },
				onDelete: "CASCADE",
				onUpdate: "CASCADE"
			});
			await queryInterface.addIndex("refresh_tokens", ["id_user"], { name: "idx_refresh_tokens_user" });
		}
	},

	async down(queryInterface) {
		await queryInterface.dropTable("refresh_tokens");
		await queryInterface.dropTable("users");
	}
};
