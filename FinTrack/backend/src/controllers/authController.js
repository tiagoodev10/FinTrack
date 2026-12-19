const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const { OAuth2Client } = require("google-auth-library");
const { models, sequelize } = require("../config/database");
const logger = require("../utils/logger");

const GOOGLE_STATE_COOKIE = "fintrack-google-state";
const GOOGLE_VERIFIER_COOKIE = "fintrack-google-verifier";
const GOOGLE_STATE_MAX_AGE = 10 * 60 * 1000;
const GOOGLE_CODE_MAX_AGE = 60 * 1000;

const publicUser = (user) => ({
	id_user: user.id_user,
	name_user: user.name_user,
	email: user.email
});

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const googleConfig = () => {
	const clientId = process.env.GOOGLE_CLIENT_ID || process.env.OAUTH_CLIENT_ID;
	const clientSecret = process.env.GOOGLE_CLIENT_SECRET || process.env.OAUTH_CLIENT_SECRET;
	const redirectUri = process.env.GOOGLE_REDIRECT_URI || (
		process.env.NODE_ENV === "production"
			? ""
			: `http://localhost:${process.env.PORT || 3000}/api/auth/google/callback`
	);
	if (!clientId || !clientSecret || !redirectUri) {
		throw new Error("Google OAuth não está configurado.");
	}
	const parsedRedirectUri = new URL(redirectUri);
	if (
		!["http:", "https:"].includes(parsedRedirectUri.protocol) ||
		(process.env.NODE_ENV === "production" && parsedRedirectUri.protocol !== "https:")
	) {
		throw new Error("O redirect URI do Google deve usar HTTPS em produção.");
	}
	return {
		clientId,
		client: new OAuth2Client(clientId, clientSecret, redirectUri)
	};
};

const getFrontendCallbackUrl = (error) => {
	const frontendUrl = process.env.FRONTEND_URL || (
		process.env.NODE_ENV === "production" ? "" : "http://localhost:5500"
	);
	if (!frontendUrl) throw new Error("FRONTEND_URL não está configurado.");
	const callbackUrl = new URL("/auth/google/callback", frontendUrl);
	if (
		!["http:", "https:"].includes(callbackUrl.protocol) ||
		(process.env.NODE_ENV === "production" && callbackUrl.protocol !== "https:")
	) {
		throw new Error("FRONTEND_URL deve usar HTTPS em produção.");
	}
	if (error) callbackUrl.hash = new URLSearchParams({ error }).toString();
	return callbackUrl.toString();
};

const getCookie = (req, name) => {
	const cookies = req.headers.cookie?.split(";") ?? [];
	for (const cookie of cookies) {
		const separator = cookie.indexOf("=");
		if (separator < 0 || cookie.slice(0, separator).trim() !== name) continue;
		try {
			return decodeURIComponent(cookie.slice(separator + 1).trim());
		} catch {
			return "";
		}
	}
	return "";
};

const secureCookieOptions = (maxAge) => ({
	httpOnly: true,
	secure: process.env.NODE_ENV === "production",
	sameSite: "lax",
	maxAge,
	path: "/api/auth/google/callback"
});

const googleFailure = (res, error = "google_auth_failed") =>
	res.redirect(302, getFrontendCallbackUrl(error));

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

const googleStart = async (req, res) => {
	try {
		const { client } = googleConfig();
		const state = crypto.randomBytes(32).toString("base64url");
		const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
		res.cookie(GOOGLE_STATE_COOKIE, state, secureCookieOptions(GOOGLE_STATE_MAX_AGE));
		res.cookie(GOOGLE_VERIFIER_COOKIE, codeVerifier, secureCookieOptions(GOOGLE_STATE_MAX_AGE));
		return res.redirect(client.generateAuthUrl({
			access_type: "online",
			prompt: "select_account",
			scope: ["openid", "email", "profile"],
			state,
			code_challenge: codeChallenge,
			code_challenge_method: "S256"
		}));
	} catch (error) {
		logger.error("Não foi possível iniciar a autenticação Google");
		return googleFailure(res, "google_not_configured");
	}
};

const googleCallback = async (req, res) => {
	const cookieState = getCookie(req, GOOGLE_STATE_COOKIE);
	const codeVerifier = getCookie(req, GOOGLE_VERIFIER_COOKIE);
	const queryState = typeof req.query.state === "string" ? req.query.state : "";
	res.clearCookie(GOOGLE_STATE_COOKIE, secureCookieOptions(0));
	res.clearCookie(GOOGLE_VERIFIER_COOKIE, secureCookieOptions(0));

	const expectedState = Buffer.from(cookieState);
	const receivedState = Buffer.from(queryState);
	if (
		!cookieState ||
		!codeVerifier ||
		expectedState.length !== receivedState.length ||
		!crypto.timingSafeEqual(expectedState, receivedState)
	) {
		logger.warn("Estado OAuth Google inválido");
		return googleFailure(res);
	}

	try {
		const { client, clientId } = googleConfig();
		const code = typeof req.query.code === "string" ? req.query.code : "";
		if (!code) return googleFailure(res);

		const { tokens } = await client.getToken({ code, codeVerifier });
		if (!tokens.id_token) return googleFailure(res);
		const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: clientId });
		const payload = ticket.getPayload();
		if (
			!payload?.sub ||
			(payload.email_verified !== true && payload.email_verified !== "true") ||
			typeof payload.email !== "string"
		) {
			logger.warn("Conta Google sem e-mail verificado");
			return googleFailure(res);
		}

		const email = payload.email.trim().toLowerCase();
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
			logger.warn("Conta Google retornou um e-mail inválido");
			return googleFailure(res);
		}
		let user;
		try {
			user = await sequelize.transaction(async (transaction) => {
				let matchedUser = await models.User.findOne({
					where: { google_subject: payload.sub },
					transaction,
					lock: transaction.LOCK.UPDATE
				});
				if (matchedUser) return matchedUser;

				matchedUser = await models.User.findOne({
					where: { email },
					transaction,
					lock: transaction.LOCK.UPDATE
				});
				if (matchedUser) {
					if (matchedUser.google_subject) return null;
					await matchedUser.update({ google_subject: payload.sub }, { transaction });
					return matchedUser;
				}

				return models.User.create({
					name_user: (payload.name || email.split("@")[0]).trim().slice(0, 120),
					email,
					google_subject: payload.sub,
					password_hash: await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 12)
				}, { transaction });
			});
		} catch (error) {
			if (error.name !== "SequelizeUniqueConstraintError") throw error;
			user = await models.User.findOne({ where: { google_subject: payload.sub } });
		}
		if (!user) {
			logger.warn("Conta já vinculada a outra identidade Google");
			return googleFailure(res);
		}

		await models.GoogleAuthCode.destroy({ where: { expires_at: { [Op.lte]: new Date() } } });
		const loginCode = crypto.randomBytes(32).toString("base64url");
		await models.GoogleAuthCode.create({
			id_user: Number(user.id_user),
			token_hash: hashToken(loginCode),
			expires_at: new Date(Date.now() + GOOGLE_CODE_MAX_AGE)
		});
		const callbackUrl = new URL(getFrontendCallbackUrl());
		callbackUrl.hash = new URLSearchParams({ code: loginCode }).toString();
		return res.redirect(302, callbackUrl.toString());
	} catch (error) {
		logger.error("Falha ao validar a autenticação Google");
		return googleFailure(res);
	}
};

const googleExchange = async (req, res) => {
	const code = typeof req.body?.code === "string" ? req.body.code : "";
	if (!/^[A-Za-z0-9_-]{43}$/.test(code)) {
		return res.status(401).json({ message: "Código de autenticação inválido ou expirado." });
	}

	try {
		const user = await sequelize.transaction(async (transaction) => {
			const authCode = await models.GoogleAuthCode.findOne({
				where: {
					token_hash: hashToken(code),
					expires_at: { [Op.gt]: new Date() }
				},
				transaction,
				lock: transaction.LOCK.UPDATE
			});
			if (!authCode) return null;

			await authCode.destroy({ transaction });
			return models.User.findByPk(authCode.id_user, { transaction });
		});
		if (!user) {
			return res.status(401).json({ message: "Código de autenticação inválido ou expirado." });
		}
		return authResponse(res, 200, user);
	} catch (error) {
		logger.error("Falha ao concluir a autenticação Google");
		return res.status(500).json({ message: "Não foi possível iniciar a sessão." });
	}
};

module.exports = { register, login, refresh, logout, me, googleStart, googleCallback, googleExchange };
