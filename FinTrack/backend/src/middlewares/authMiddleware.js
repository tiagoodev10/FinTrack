const jwt = require("jsonwebtoken");

const authenticate = (req, res, next) => {
	const authorization = req.get("authorization");
	const [scheme, token] = authorization?.split(" ") ?? [];

	if (scheme !== "Bearer" || !token) {
		return res.status(401).json({ message: "Autenticação necessária." });
	}

	try {
		const secret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
		const payload = jwt.verify(token, secret);
		const idUser = Number(payload?.id_user);
		if (!payload || typeof payload !== "object" || !Number.isInteger(idUser)) {
			return res.status(401).json({ message: "Token inválido." });
		}

		req.user = { id_user: idUser };
		return next();
	} catch {
		return res.status(401).json({ message: "Token inválido ou expirado." });
	}
};

module.exports = authenticate;
