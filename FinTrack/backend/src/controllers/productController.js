const productService = require("../services/productService");
const searchProducts = require("../services/searchProducts");

const getProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const product = await productService.getProduct(id);

        if (!product) {
            return res.status(404).json({
                message: "Produto não encontrado"
            });
        }

        return res.status(200).json(product);

    } catch (error) {
        return res.status(500).json({
            message: "Erro ao buscar produto"
        });
    }
};

const getAllProducts = async (req, res) => {
    try {
        const products = await productService.getAllProducts();

        if(!products || products.length === 0) {
            return res.status(404).json({
                message: "Nenhum produto encontrado"
            });
        }

        return res.status(200).json(products);

    } catch (error){
        return res.status(500).json({
            message: "Erro ao buscar produtos"
        });
    }
    module.exports = {
        getProduct,
        getAllProducts
    };
};
 