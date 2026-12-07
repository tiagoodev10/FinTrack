const { models } = require("../config/database");
const logger = require("../utils/logger");

const findAll = async (req, res) => {
	try {
		const favorites = await models.FavoriteProduct.findAll({
			where: { id_user: req.user.id_user },
			include: [{ model: models.Product, as: "product" }],
			order: [["created_at", "DESC"]]
		});
		logger.info("Favoritos listados", { userId: req.user.id_user, count: favorites.length });
		return res.status(200).json(favorites);
	} catch (error) {
		logger.error("Erro ao listar favoritos", error);
		return res.status(500).json({ message: "Não foi possível carregar os favoritos." });
	}
};

const create = async (req, res) => {
	const body = req.body ?? {};
	const productName = typeof body.productName === "string" ? body.productName.trim() : "";

	if (!productName || productName.length > 255) {
		return res.status(400).json({ message: "Informe um produto válido." });
	}

	try {
		let product = await models.Product.findOne({ where: { name_products: productName } });
		if (!product) {
			product = await models.Product.create({ name_products: productName });
		}

		const [favorite, created] = await models.FavoriteProduct.findOrCreate({
			where: { id_user: req.user.id_user, id_prod: product.id_prod },
			defaults: { id_user: req.user.id_user, id_prod: product.id_prod }
		});
		await favorite.reload({ include: [{ model: models.Product, as: "product" }] });

		logger.info(created ? "Favorito criado" : "Favorito já existia", {
			userId: req.user.id_user,
			productId: product.id_prod
		});
		return res.status(created ? 201 : 200).json(favorite);
	} catch (error) {
		logger.error("Erro ao favoritar produto", error);
		return res.status(500).json({ message: "Não foi possível favoritar o produto." });
	}
};

const remove = async (req, res) => {
	const productId = Number(req.params.productId);
	if (!Number.isSafeInteger(productId) || productId <= 0) {
		return res.status(400).json({ message: "Identificador de produto inválido." });
	}

	try {
		const deleted = await models.FavoriteProduct.destroy({
			where: { id_user: req.user.id_user, id_prod: productId }
		});
		if (!deleted) {
			logger.warn("Tentativa de remover favorito inexistente", {
				userId: req.user.id_user,
				productId
			});
			return res.status(404).json({ message: "Favorito não encontrado." });
		}
		logger.info("Favorito removido", { userId: req.user.id_user, productId });
		return res.status(204).end();
	} catch (error) {
		logger.error("Erro ao remover favorito", error);
		return res.status(500).json({ message: "Não foi possível remover o favorito." });
	}
};

module.exports = { findAll, create, delete: remove };