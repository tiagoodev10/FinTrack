const { DataTypes } = require("sequelize");

const defineProduct = require("./Products");
const defineStore = require("./Stores");
const defineProductOffer = require("./ProductOffers");
const definePriceHistory = require("./PriceHistory");
const defineUser = require("./Users");
const defineRefreshToken = require("./RefreshToken");
const defineGoogleAuthCode = require("./GoogleAuthCode");

const initModels = (sequelize) => {
    const Product = defineProduct(sequelize, DataTypes);
    const Store = defineStore(sequelize, DataTypes);
    const ProductOffer = defineProductOffer(sequelize, DataTypes);
    const PriceHistory = definePriceHistory(sequelize, DataTypes);
    const User = defineUser(sequelize, DataTypes);
    const RefreshToken = defineRefreshToken(sequelize, DataTypes);
    const GoogleAuthCode = defineGoogleAuthCode(sequelize, DataTypes);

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

    User.hasMany(RefreshToken, {
        foreignKey: "id_user",
        sourceKey: "id_user",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "refreshTokens"
    });
    RefreshToken.belongsTo(User, {
        foreignKey: "id_user",
        targetKey: "id_user",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "user"
    });
    User.hasMany(GoogleAuthCode, {
        foreignKey: "id_user",
        sourceKey: "id_user",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "googleAuthCodes"
    });
    GoogleAuthCode.belongsTo(User, {
        foreignKey: "id_user",
        targetKey: "id_user",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
        as: "user"
    });

    return { Product, Store, ProductOffer, PriceHistory, User, RefreshToken, GoogleAuthCode };
};

module.exports = initModels;