module.exports = (sequelize, DataTypes) => sequelize.define(
	"ProductOffer",
	{
		id_prodof: {
			type: DataTypes.INTEGER,
			primaryKey: true,
			autoIncrement: true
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
		id_sto: {
			type: DataTypes.INTEGER,
			allowNull: false,
			references: {
				model: "stores",
				key: "id_sto"
			},
			onDelete: "CASCADE",
			onUpdate: "CASCADE"
		},
		price: {
			type: DataTypes.DECIMAL(10, 2),
			allowNull: false
		},
		original_price: {
			type: DataTypes.DECIMAL(10, 2),
			allowNull: true
		},
		shipping_price: {
			type: DataTypes.DECIMAL(10, 2),
			allowNull: true,
			defaultValue: 0
		},
		url: {
			type: DataTypes.STRING(500),
			allowNull: false
		},
		availability: {
			type: DataTypes.ENUM("baixa", "media", "alta"),
			allowNull: true
		},
		last_checked_at: {
			type: DataTypes.DATE,
			allowNull: true
		},
		created_at: {
			type: DataTypes.DATE,
			allowNull: true,
			defaultValue: DataTypes.NOW
		},
		updated_at: {
			type: DataTypes.DATE,
			allowNull: true,
			defaultValue: DataTypes.NOW
		}
	},
	{
		tableName: "product_offers",
		timestamps: true,
		createdAt: "created_at",
		updatedAt: "updated_at"
	}
);