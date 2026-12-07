module.exports = (sequelize, DataTypes) => sequelize.define(
	"Store",
	{
		id_sto: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		name_stores: {
			type: DataTypes.STRING(255),
			allowNull: false
		},
		is_active: {
			type: DataTypes.BOOLEAN,
			allowNull: true,
			defaultValue: true
		},
		domain: {
			type: DataTypes.STRING(255),
			allowNull: false,
			unique: true
		}
	},
	{
		tableName: "stores",
		timestamps: false
	}
);