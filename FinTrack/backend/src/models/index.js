const { DataTypes } = require("sequelize");

const defineProduct = require("./Products");
const defineStore = require("./Stores");
const defineProductOffer = require("./ProductOffers");
const definePriceHistory = require("./PriceHistory");

const initModels = (sequelize) => {
    const Product = defineProduct(sequelize, DataTypes);
    const Store = defineStore(sequelize, DataTypes);
    const ProductOffer = defineProductOffer(sequelize, DataTypes);
    const PriceHistory = definePriceHistory(sequelize, DataTypes);

    Product.hasMany(ProductOffer, {
        foreignKey: "id_prod",
        sourceKey: "id_prod",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "offers"
    });
    ProductOffer.belongsTo(Product, {
        foreignKey: "id_prod",
        targetKey: "id_prod",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "product"
    });

    Store.hasMany(ProductOffer, {
        foreignKey: "id_sto",
        sourceKey: "id_sto",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "offers"
    });
    ProductOffer.belongsTo(Store, {
        foreignKey: "id_sto",
        targetKey: "id_sto",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "store"
    });

    ProductOffer.hasMany(PriceHistory, {
        foreignKey: "id_prodof",
        sourceKey: "id_prodof",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "priceHistory"
    });
    PriceHistory.belongsTo(ProductOffer, {
        foreignKey: "id_prodof",
        targetKey: "id_prodof",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "offer"
    });

    return { Product, Store, ProductOffer, PriceHistory };
};

module.exports = initModels;