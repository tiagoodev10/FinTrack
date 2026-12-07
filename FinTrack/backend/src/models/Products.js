module.exports = (sequelize, DataTypes) => sequelize.define(
	"Product",
	{
		id_prod: {
			type: DataTypes.BIGINT.UNSIGNED,
			primaryKey: true,
			autoIncrement: true
		},
		name_products: {
			type: DataTypes.STRING(255),
			allowNull: false
		},
		description_prod: {
			type: DataTypes.TEXT,
			allowNull: true
		},
		brand: {
			type: DataTypes.STRING(120),
			allowNull: true
		},
		model: {
			type: DataTypes.STRING(120),
			allowNull: true
		}
	},
	{
		tableName: "products",
		timestamps: true,
		createdAt: "created_at",
		updatedAt: "updated_at"
	}
);
