module.exports = (sequelize, DataTypes) => sequelize.define(
	"PriceHistory",
	{
		id: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		id_prodof: {
			type: DataTypes.INTEGER,
			allowNull: false,
			references: {
				model: "product_offers",
				key: "id_prodof"
			},
			onDelete: "CASCADE",
			onUpdate: "CASCADE"
		},
		price: {
			type: DataTypes.DECIMAL(10, 2),
			allowNull: false
		},
		recorded_at: {
			type: DataTypes.DATE,
			allowNull: true,
			defaultValue: DataTypes.NOW
		}
	},
	{
		tableName: "price_history",
		timestamps: false
	}
);