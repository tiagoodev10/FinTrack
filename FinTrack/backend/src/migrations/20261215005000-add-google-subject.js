"use strict";

module.exports = {
	async up(queryInterface, Sequelize) {
		await queryInterface.addColumn("users", "google_subject", {
			type: Sequelize.STRING(255),
			allowNull: true
		});
		await queryInterface.addIndex("users", ["google_subject"], {
			unique: true,
			name: "uq_users_google_subject"
		});
	},

	async down(queryInterface) {
		await queryInterface.removeIndex("users", "uq_users_google_subject");
		await queryInterface.removeColumn("users", "google_subject");
	}
};
