const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { models } = require("../config/database");
const logger = require("../utils/logger");

const publicUser = (user) => ({
	id_user: user.id_user,
	name_user: user.name_user,
	email: user.email
});

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const getExpiration = (token) => {
	const payload = jwt.decode(token);
	return payload?.exp ? new Date(payload.exp * 1000) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
};

const createTokens = async (user) => {
	const idUser = Number(user.id_user);
	const accessToken = jwt.sign(
		{ id_user: idUser, email: user.email },
		process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET,
		{ expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m" }
	);
	const refreshToken = jwt.sign(
		{ id_user: idUser, type: "refresh" },
		process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
		{ expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" }
	);

	await models.RefreshToken.create({
		id_user: idUser,
		token_hash: hashToken(refreshToken),
		expires_at: getExpiration(refreshToken)
	});

	return { accessToken, refreshToken };
};

const authResponse = async (res, status, user) => {
	const tokens = await createTokens(user);
	return res.status(status).json({
		...tokens,
		user: publicUser(user)
	});
};

const register = async (req, res) => {
	const body = req.body ?? {};
	const name = typeof body.name === "string" ? body.name.trim() : "";
	const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
	const password = typeof body.password === "string" ? body.password : "";

	if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255 || password.length < 8) {
		return res.status(400).json({
			message: "Informe nome, e-mail válido e senha com pelo menos 8 caracteres."
		});
	}

	try {
		const existingUser = await models.User.findOne({ where: { email } });
		if (existingUser) {
			return res.status(409).json({ message: "Este e-mail já está cadastrado." });
		}

		const user = await models.User.create({
			name_user: name,
			email,
			password_hash: await bcrypt.hash(password, 12)
		});
		logger.info("Usuário cadastrado", { userId: user.id_user });
		return authResponse(res, 201, user);
	} catch (error) {
		if (error.name === "SequelizeUniqueConstraintError") {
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
			logger.warn("Falha de autenticação", { email });
			return res.status(401).json({ message: "E-mail ou senha inválidos." });
		}

		logger.info("Usuário autenticou", { userId: user.id_user });
		return authResponse(res, 200, user);
	} catch (error) {
		logger.error("Erro no login", error);
		return res.status(500).json({ message: "Não foi possível iniciar a sessão." });
	}
};

const refresh = async (req, res) => {
	const refreshToken = typeof req.body?.refreshToken === "string" ? req.body.refreshToken : "";
	if (!refreshToken) {
		return res.status(401).json({ message: "Refresh token não informado." });
	}

	try {
		const payload = jwt.verify(
			refreshToken,
			process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET
		);
		const idUser = Number(payload?.id_user);
		if (!payload || payload.type !== "refresh" || !Number.isInteger(idUser)) {
			return res.status(401).json({ message: "Refresh token inválido." });
		}

		const stored = await models.RefreshToken.findOne({
			where: {
				token_hash: hashToken(refreshToken),
				id_user: idUser,
				revoked_at: null
			}
		});
		if (!stored || stored.expires_at <= new Date()) {
			return res.status(401).json({ message: "Refresh token expirado ou revogado." });
		}

		const user = await models.User.findByPk(idUser);
		if (!user) {
			await stored.update({ revoked_at: new Date() });
			return res.status(401).json({ message: "Usuário não encontrado." });
		}

		await stored.update({ revoked_at: new Date() });
		return authResponse(res, 200, user);
	} catch {
		return res.status(401).json({ message: "Refresh token inválido ou expirado." });
	}
};

const logout = async (req, res) => {
	const refreshToken = typeof req.body?.refreshToken === "string" ? req.body.refreshToken : "";
	if (refreshToken) {
		await models.RefreshToken.update(
			{ revoked_at: new Date() },
			{ where: { token_hash: hashToken(refreshToken), revoked_at: null } }
		);
	}
	return res.status(204).end();
};

const me = async (req, res) => {
	try {
		const user = await models.User.findByPk(req.user.id_user);
		if (!user) {
			return res.status(401).json({ message: "A conta desta sessão não existe mais." });
		}
		return res.status(200).json(publicUser(user));
	} catch (error) {
		logger.error("Erro ao consultar a conta", error);
		return res.status(500).json({ message: "Não foi possível carregar a conta." });
	}
};

module.exports = { register, login, refresh, logout, me };
