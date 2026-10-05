module.exports = (sequelize, DataTypes) => sequelize.define(
	"Search",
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
		search_term: {
			type: DataTypes.STRING(225),
			allowNull: false
		},
		search_at: {
			type: DataTypes.DATE,
			allowNull: false,
			defaultValue: DataTypes.NOW
		}
	},
	{
		tableName: "searches",
		timestamps: false
	}
);
