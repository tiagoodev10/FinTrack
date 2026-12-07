module.exports = (sequelize, DataTypes) => sequelize.define(
	"User",
	{
		id_user: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		name_user: {
			type: DataTypes.STRING(250),
			allowNull: false
		},
		password_hash: {
			type: DataTypes.STRING(250),
			allowNull: false
		},
		email: {
			type: DataTypes.STRING(250),
			allowNull: false,
			unique: true
		},
		created_at: {
			type: DataTypes.DATE,
			allowNull: false,
			defaultValue: DataTypes.NOW
		},
		updated_at: {
			type: DataTypes.DATE,
			allowNull: false,
			defaultValue: DataTypes.NOW
		}
	},
	{
		tableName: "users",
		timestamps: true,
		createdAt: "created_at",
		updatedAt: "updated_at",
		underscored: true
	}
);
