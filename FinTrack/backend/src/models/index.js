const { DataTypes } = require("sequelize");

const defineUser = require("./Users");
const defineProduct = require("./Products");
const defineStore = require("./Stores");
const defineProductOffer = require("./ProductOffers");
const definePriceHistory = require("./PriceHistory");
const defineFavoriteProduct = require("./Favorites");
const defineSearch = require("./SearchHistory");

const initModels = (sequelize) => {
    const User = defineUser(sequelize, DataTypes);
    const Product = defineProduct(sequelize, DataTypes);
    const Store = defineStore(sequelize, DataTypes);
    const ProductOffer = defineProductOffer(sequelize, DataTypes);
    const PriceHistory = definePriceHistory(sequelize, DataTypes);
    const FavoriteProduct = defineFavoriteProduct(sequelize, DataTypes);
    const Search = defineSearch(sequelize, DataTypes);

    User.hasMany(FavoriteProduct, {
        foreignKey: "id_user",
        sourceKey: "id_user",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "favorites"
    });
    FavoriteProduct.belongsTo(User, {
        foreignKey: "id_user",
        targetKey: "id_user",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "user"
    });

    Product.hasMany(FavoriteProduct, {
        foreignKey: "id_prod",
        sourceKey: "id_prod",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "favoritedBy"
    });
    FavoriteProduct.belongsTo(Product, {
        foreignKey: "id_prod",
        targetKey: "id_prod",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "product"
    });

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

    User.hasMany(Search, {
        foreignKey: "id_user",
        sourceKey: "id_user",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "searches"
    });
    Search.belongsTo(User, {
        foreignKey: "id_user",
        targetKey: "id_user",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "user"
    });

    return { User, Product, Store, ProductOffer, PriceHistory, Search, FavoriteProduct };
};

module.exports = initModels;