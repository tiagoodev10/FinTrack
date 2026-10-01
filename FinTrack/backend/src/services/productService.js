const { Op } = require("sequelize");
const Product = require("../models/Product");

const getProduct = async (id) => {
    return Product.findByPk(id);
};

const getAllProducts = async () => {
    return Product.findAll();
};

const searchProducts = async (search) => {
    if (!search || !search.trim()) {
        return getAllProducts();
    }

    return Product.findAll({
        where: {
            name: {
                [Op.like]: `%${search.trim()}%`
            }
        }
    });
};

module.exports = {
    getProduct,
    getAllProducts,
    searchProducts
};