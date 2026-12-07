module.exports = (sequelize, DataTypes) => sequelize.define(
	"Search",
	{
		id: {
			type: DataTypes.BIGINT.UNSIGNED,
			primaryKey: true,
			autoIncrement: true
		},
		id_user: {
			type: DataTypes.BIGINT.UNSIGNED,
			allowNull: false,
			references: {
				model: "users",
				key: "id_user"
			},
			onDelete: "CASCADE",
			onUpdate: "CASCADE"
		},
		search_term: {
			type: DataTypes.STRING(255),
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
