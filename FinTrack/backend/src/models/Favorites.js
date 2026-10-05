module.exports = (sequelize, DataTypes) => sequelize.define(
	"FavoriteProduct",
	{
		id: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		id_user: {
			type: DataTypes.INTEGER,
			allowNull: false,
			references: {
				model: "users",
				key: "id_user"
			},
			onDelete: "CASCADE",
			onUpdate: "CASCADE"
		},
		id_prod: {
			type: DataTypes.INTEGER,
			allowNull: false,
			references: {
				model: "products",
				key: "id_prod"
			},
			onDelete: "CASCADE",
			onUpdate: "CASCADE"
		},
		created_at: {
			type: DataTypes.DATE,
			allowNull: false,
			defaultValue: DataTypes.NOW
		}
	},
	{
		tableName: "favorites",
		timestamps: false,
		indexes: [
			{
				unique: true,
				name: "unique_favorite",
				fields: ["id_user", "id_prod"]
			}
		]
	}
);
