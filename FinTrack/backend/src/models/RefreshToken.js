module.exports = (sequelize, DataTypes) => sequelize.define(
	"RefreshToken",
	{
		id: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
		},
		userId: {
			type: DataTypes.INTEGER,
			allowNull: false
		},
		token: {
			type: DataTypes.STRING(512),
			allowNull: false,
			unique: true
		},
		expiresAt: {
			type: DataTypes.DATE,
			allowNull: false
		},
		revoked: {
			type: DataTypes.BOOLEAN,
			allowNull: false,
			defaultValue: false
		}
	},
	{
		tableName: "refresh_tokens",
		timestamps: true,
		underscored: true
	}
);
