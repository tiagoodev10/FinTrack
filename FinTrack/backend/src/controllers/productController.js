const { models } = require("../config/database");
const logger = require("../utils/logger");

// Lista os produtos cadastrados no catálogo.
const findAll = async (req, res) => {
	const products = await models.Product.findAll();
	logger.info("Produtos listados", { count: products.length });
	return res.status(200).json(products);
};

// Busca um produto pelo identificador e responde 404 quando não existe.
const findOne = async (req, res) => {
	const product = await models.Product.findByPk(req.params.id);
	if (!product) {
		logger.warn("Produto não encontrado", { productId: req.params.id });
		return res.status(404).json({ message: "Produto não encontrado." });
	}
	logger.info("Produto consultado", { productId: product.id_prod });
	return res.status(200).json(product);
};

// Cadastra um produto após validar o nome obrigatório.
const create = async (req, res) => {
	const body = req.body ?? {};
	const name = typeof body.name_products === "string" ? body.name_products.trim() : "";
	if (!name || name.length > 255) {
		return res.status(400).json({ message: "Informe um nome válido para o produto." });
	}

	const product = await models.Product.create({
		name_products: name,
		description_prod: body.description_prod ?? null,
		brand: body.brand ?? null,
		model: body.model ?? null
	});
	logger.info("Produto criado", { productId: product.id_prod });
	return res.status(201).json(product);
};

// Atualiza apenas os campos enviados, preservando os demais dados do produto.
const update = async (req, res) => {
	const product = await models.Product.findByPk(req.params.id);
	if (!product) {
		logger.warn("Tentativa de atualizar produto inexistente", { productId: req.params.id });
		return res.status(404).json({ message: "Produto não encontrado." });
	}

	const body = req.body ?? {};
	const updates = {};
	for (const field of ["name_products", "description_prod", "brand", "model"]) {
		if (Object.hasOwn(body, field)) {
			updates[field] = body[field];
		}
	}
	if (Object.keys(updates).length === 0) {
		return res.status(400).json({ message: "Informe ao menos um campo válido para atualizar." });
	}
	if (typeof updates.name_products === "string") {
		updates.name_products = updates.name_products.trim();
		if (!updates.name_products || updates.name_products.length > 255) {
			return res.status(400).json({ message: "Nome de produto inválido." });
		}
	}
	await product.update(updates);
	logger.info("Produto atualizado", { productId: product.id_prod, fields: Object.keys(updates) });
	return res.status(200).json(product);
};

// Exclui o produto indicado, retornando 404 se ele não estiver cadastrado.
const remove = async (req, res) => {
	const product = await models.Product.findByPk(req.params.id);
	if (!product) {
		logger.warn("Tentativa de remover produto inexistente", { productId: req.params.id });
		return res.status(404).json({ message: "Produto não encontrado." });
	}

	await product.destroy();
	logger.info("Produto removido", { productId: req.params.id });
	return res.status(204).end();
};

module.exports = { create, findAll, findOne, update, delete: remove };
 