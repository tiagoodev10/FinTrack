"use strict";

const tableNames = [
	"users",
	"products",
	"stores",
	"product_offers",
	"price_history",
	"searches",
	"favorites"
];

const getTableName = (table) => typeof table === "string" ? table : table.tableName;

const validateExistingSchema = async (queryInterface) => {
	const users = await queryInterface.describeTable("users");
	const products = await queryInterface.describeTable("products");
	const offers = await queryInterface.describeTable("product_offers");

	const hasUnsignedUserId = /BIGINT(?:\(\d+\))? UNSIGNED/.test(users.id_user?.type?.toUpperCase() ?? "");
	const hasProductTimestamps = products.created_at && products.updated_at;
	const hasNoProductPrice = !products.price;
	const hasExpectedOfferUrl = offers.url?.type?.toUpperCase().includes("2048");

	if (!hasUnsignedUserId || !hasProductTimestamps || !hasNoProductPrice || !hasExpectedOfferUrl) {
		throw new Error(
			"O schema existente não corresponde ao script FINTRACK enviado. " +
			"Revise as tabelas antes de registrar esta migration.",
		);
	}
};

const addForeignKey = (queryInterface, table, column, referencedTable, referencedColumn, name) =>
	queryInterface.addConstraint(table, {
		fields: [column],
		type: "foreign key",
		name,
		references: { table: referencedTable, field: referencedColumn },
		onDelete: "CASCADE",
		onUpdate: "CASCADE"
	});

module.exports = {
	async up(queryInterface, Sequelize) {
		const existingTables = new Set(
			(await queryInterface.showAllTables()).map(getTableName).map((name) => name.toLowerCase()),
		);
		const existingDomainTables = tableNames.filter((name) => existingTables.has(name));

		if (existingDomainTables.length === tableNames.length) {
			await validateExistingSchema(queryInterface);
			return;
		}
		if (existingDomainTables.length > 0) {
			throw new Error(
				`Schema parcial detectado (${existingDomainTables.join(", ")}). ` +
				"Complete ou corrija as tabelas antes de executar as migrations.",
			);
		}

		const id = Sequelize.BIGINT.UNSIGNED;
		const timestamp = {
			type: Sequelize.DATE,
			allowNull: false,
			defaultValue: Sequelize.literal("CURRENT_TIMESTAMP")
		};
		const updatedTimestamp = {
			...timestamp,
			onUpdate: "CURRENT_TIMESTAMP"
		};

		await queryInterface.createTable("users", {
			id_user: { type: id, primaryKey: true, autoIncrement: true, allowNull: false },
			name_user: { type: Sequelize.STRING(120), allowNull: false },
			email: { type: Sequelize.STRING(255), allowNull: false },
			password_hash: { type: Sequelize.STRING(255), allowNull: false },
			created_at: timestamp,
			updated_at: updatedTimestamp
		});
		await queryInterface.addConstraint("users", {
			fields: ["email"],
			type: "unique",
			name: "uq_users_email"
		});

		await queryInterface.createTable("products", {
			id_prod: { type: id, primaryKey: true, autoIncrement: true, allowNull: false },
			name_products: { type: Sequelize.STRING(255), allowNull: false },
			description_prod: { type: Sequelize.TEXT, allowNull: true },
			brand: { type: Sequelize.STRING(120), allowNull: true },
			model: { type: Sequelize.STRING(120), allowNull: true },
			created_at: timestamp,
			updated_at: updatedTimestamp
		});
		await queryInterface.addIndex("products", ["name_products"], { name: "idx_products_name" });
		await queryInterface.addIndex("products", ["brand"], { name: "idx_products_brand" });

		await queryInterface.createTable("stores", {
			id_sto: { type: id, primaryKey: true, autoIncrement: true, allowNull: false },
			name_stores: { type: Sequelize.STRING(150), allowNull: false },
			is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
			domain: { type: Sequelize.STRING(255), allowNull: false },
			created_at: timestamp,
			updated_at: updatedTimestamp
		});
		await queryInterface.addConstraint("stores", {
			fields: ["domain"],
			type: "unique",
			name: "uq_stores_domain"
		});
		await queryInterface.addIndex("stores", ["name_stores"], { name: "idx_stores_name" });

		await queryInterface.createTable("product_offers", {
			id_prodof: { type: id, primaryKey: true, autoIncrement: true, allowNull: false },
			id_prod: { type: id, allowNull: false },
			id_sto: { type: id, allowNull: false },
			price: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
			original_price: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
			shipping_price: { type: Sequelize.DECIMAL(12, 2), allowNull: true, defaultValue: null },
			url: { type: Sequelize.STRING(2048), allowNull: false },
			availability: {
				type: Sequelize.ENUM("baixa", "media", "alta"),
				allowNull: false,
				defaultValue: "alta"
			},
			last_checked_at: { type: Sequelize.DATE, allowNull: true },
			created_at: timestamp,
			updated_at: updatedTimestamp
		});
		await addForeignKey(queryInterface, "product_offers", "id_prod", "products", "id_prod", "fk_offers_product");
		await addForeignKey(queryInterface, "product_offers", "id_sto", "stores", "id_sto", "fk_offers_store");
		await queryInterface.addIndex("product_offers", ["id_prod"], { name: "idx_offers_product" });
		await queryInterface.addIndex("product_offers", ["id_sto"], { name: "idx_offers_store" });
		await queryInterface.addIndex("product_offers", ["price"], { name: "idx_offers_price" });
		await queryInterface.addIndex("product_offers", ["id_prod", "price"], { name: "idx_offers_product_price" });
		await queryInterface.addIndex("product_offers", ["id_sto", "id_prod"], { name: "idx_offers_store_product" });
		await queryInterface.sequelize.query(
			"ALTER TABLE `product_offers` " +
			"ADD CONSTRAINT `chk_offer_price` CHECK (`price` >= 0), " +
			"ADD CONSTRAINT `chk_offer_original_price` CHECK (`original_price` IS NULL OR `original_price` >= 0), " +
			"ADD CONSTRAINT `chk_offer_shipping` CHECK (`shipping_price` IS NULL OR `shipping_price` >= 0)",
		);

		await queryInterface.createTable("price_history", {
			id: { type: id, primaryKey: true, autoIncrement: true, allowNull: false },
			id_prodof: { type: id, allowNull: false },
			price: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
			recorded_at: timestamp
		});
		await addForeignKey(queryInterface, "price_history", "id_prodof", "product_offers", "id_prodof", "fk_history_offer");
		await queryInterface.addIndex("price_history", ["id_prodof"], { name: "idx_history_offer" });
		await queryInterface.addIndex("price_history", ["recorded_at"], { name: "idx_history_recorded" });
		await queryInterface.addIndex("price_history", ["id_prodof", "recorded_at"], { name: "idx_history_offer_date" });
		await queryInterface.sequelize.query(
			"ALTER TABLE `price_history` " +
			"ADD CONSTRAINT `chk_history_price` CHECK (`price` >= 0)",
		);

		await queryInterface.createTable("searches", {
			id: { type: id, primaryKey: true, autoIncrement: true, allowNull: false },
			id_user: { type: id, allowNull: false },
			search_term: { type: Sequelize.STRING(255), allowNull: false },
			search_at: timestamp
		});
		await addForeignKey(queryInterface, "searches", "id_user", "users", "id_user", "fk_searches_user");
		await queryInterface.addIndex("searches", ["id_user"], { name: "idx_searches_user" });
		await queryInterface.addIndex("searches", ["search_at"], { name: "idx_searches_date" });
		await queryInterface.addIndex("searches", ["id_user", "search_at"], { name: "idx_searches_user_date" });

		await queryInterface.createTable("favorites", {
			id: { type: id, primaryKey: true, autoIncrement: true, allowNull: false },
			id_user: { type: id, allowNull: false },
			id_prod: { type: id, allowNull: false },
			created_at: timestamp
		});
		await addForeignKey(queryInterface, "favorites", "id_user", "users", "id_user", "fk_favorites_user");
		await addForeignKey(queryInterface, "favorites", "id_prod", "products", "id_prod", "fk_favorites_product");
		await queryInterface.addConstraint("favorites", {
			fields: ["id_user", "id_prod"],
			type: "unique",
			name: "uq_user_product"
		});
		await queryInterface.addIndex("favorites", ["id_prod"], { name: "idx_favorites_product" });
	},

	async down() {
		throw new Error("A migration baseline do FINTRACK é não destrutiva e não deve ser revertida automaticamente.");
	}
};
