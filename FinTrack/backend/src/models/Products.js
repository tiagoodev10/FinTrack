module.exports = (sequelize, DataTypes) => sequelize.define(
	"Product",
	{
		id_prod: {
			type: DataTypes.INTEGER,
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
			type: DataTypes.STRING(255),
			allowNull: true
		},
	    model: {
			type: DataTypes.STRING(255),
			allowNull: true
		},
		price: {
			type: DataTypes.DECIMAL(10, 2),
			allowNull: false
		},
		
	},
	{
		tableName: "products",
		timestamps: false
	}
);
