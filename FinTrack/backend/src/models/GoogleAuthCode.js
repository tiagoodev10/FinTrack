module.exports = (sequelize, DataTypes) => sequelize.define(
	"GoogleAuthCode",
	{
		id: {
			type: DataTypes.BIGINT.UNSIGNED,
			primaryKey: true,
			autoIncrement: true
		},
		id_user: {
			type: DataTypes.BIGINT.UNSIGNED,
			allowNull: false
		},
		token_hash: {
			type: DataTypes.STRING(64),
			allowNull: false,
			unique: true
		},
		expires_at: {
			type: DataTypes.DATE,
			allowNull: false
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
		tableName: "google_auth_codes",
		timestamps: true,
		createdAt: "created_at",
		updatedAt: "updated_at",
		underscored: true
	}
);
