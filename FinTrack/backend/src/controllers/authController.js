const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { models } = require("../config/database");
const logger = require("../utils/logger");

const publicUser = (user) => ({
	id_user: user.id_user,
	name_user: user.name_user,
	email: user.email
});

const createToken = (user) => jwt.sign(
	{ id_user: user.id_user },
	process.env.JWT_SECRET,
	{ expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
);

const register = async (req, res) => {
	const body = req.body ?? {};
	const name = typeof body.name === "string" ? body.name.trim() : "";
	const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
	const password = typeof body.password === "string" ? body.password : "";

	if (!name || name.length > 250 || email.length > 250
		|| !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
		return res.status(400).json({ message: "Informe nome, e-mail válido e senha com pelo menos 8 caracteres." });
	}

	try {
		const existingUser = await models.User.findOne({ where: { email } });
		if (existingUser) {
			logger.warn("Tentativa de cadastro com e-mail já existente");
			return res.status(409).json({ message: "Este e-mail já está cadastrado." });
		}

		const user = await models.User.create({
			name_user: name,
			email,
			password_hash: await bcrypt.hash(password, 12)
		});
		logger.info("Usuário cadastrado", { userId: user.id_user });
		return res.status(201).json({ token: createToken(user), user: publicUser(user) });
	} catch (error) {
		if (error.name === "SequelizeUniqueConstraintError") {
			logger.warn("E-mail duplicado detectado pelo banco");
			return res.status(409).json({ message: "Este e-mail já está cadastrado." });
		}
		logger.error("Erro no cadastro", error);
		return res.status(500).json({ message: "Não foi possível criar a conta." });
	}
};

const login = async (req, res) => {
	const body = req.body ?? {};
	const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
	const password = typeof body.password === "string" ? body.password : "";

	if (!email || !password) {
		return res.status(400).json({ message: "Informe e-mail e senha." });
	}

	try {
		const user = await models.User.findOne({ where: { email } });
		if (!user || !(await bcrypt.compare(password, user.password_hash))) {
			logger.warn("Falha de autenticação");
			return res.status(401).json({ message: "E-mail ou senha inválidos." });
		}

		logger.info("Usuário autenticado", { userId: user.id_user });
		return res.status(200).json({ token: createToken(user), user: publicUser(user) });
	} catch (error) {
		logger.error("Erro no login", error);
		return res.status(500).json({ message: "Não foi possível iniciar a sessão." });
	}
};

const me = async (req, res) => {
	try {
		const user = await models.User.findByPk(req.user.id_user);
		if (!user) {
			logger.warn("Sessão consultada com usuário inexistente", { userId: req.user.id_user });
			return res.status(401).json({ message: "A conta desta sessão não existe mais." });
		}
		logger.info("Dados da conta consultados", { userId: user.id_user });
		return res.status(200).json(publicUser(user));
	} catch (error) {
		logger.error("Erro ao consultar a conta", error);
		return res.status(500).json({ message: "Não foi possível carregar a conta." });
	}
};

module.exports = { register, login, me };
