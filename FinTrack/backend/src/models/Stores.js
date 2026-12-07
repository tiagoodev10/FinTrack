module.exports = (sequelize, DataTypes) => sequelize.define(
	"Store",
	{
		id_sto: {
			type: DataTypes.BIGINT.UNSIGNED,
			primaryKey: true,
			autoIncrement: true
		},
		name_stores: {
			type: DataTypes.STRING(150),
			allowNull: false
		},
		is_active: {
			type: DataTypes.BOOLEAN,
			allowNull: false,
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
		timestamps: true,
		createdAt: "created_at",
		updatedAt: "updated_at"
	}
);