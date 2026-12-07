const jwt = require("jsonwebtoken");

const authenticate = (req, res, next) => {
	const authorization = req.get("authorization");
	const [scheme, token] = authorization?.split(" ") ?? [];

	if (scheme !== "Bearer" || !token) {
		return res.status(401).json({ message: "Autenticação necessária." });
	}

	try {
		const payload = jwt.verify(token, process.env.JWT_SECRET);
		if (!payload || typeof payload !== "object" || !Number.isInteger(payload.id_user)) {
			return res.status(401).json({ message: "Token inválido." });
		}

		req.user = { id_user: payload.id_user };
		return next();
	} catch {
		return res.status(401).json({ message: "Token inválido ou expirado." });
	}
};

module.exports = authenticate;
