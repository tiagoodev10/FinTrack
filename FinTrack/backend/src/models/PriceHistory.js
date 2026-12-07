module.exports = (sequelize, DataTypes) => sequelize.define(
	"PriceHistory",
	{
		id: {
			type: DataTypes.BIGINT.UNSIGNED,
			primaryKey: true,
			autoIncrement: true
		},
		id_prodof: {
			type: DataTypes.BIGINT.UNSIGNED,
			allowNull: false,
			references: {
				model: "product_offers",
				key: "id_prodof"
			},
			onDelete: "CASCADE",
			onUpdate: "CASCADE"
		},
		price: {
			type: DataTypes.DECIMAL(12, 2),
			allowNull: false
		},
		recorded_at: {
			type: DataTypes.DATE,
			allowNull: false,
			defaultValue: DataTypes.NOW
		}
	},
	{
		tableName: "price_history",
		timestamps: false
	}
);