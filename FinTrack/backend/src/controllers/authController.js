//Controller de autenticação
//Base( vou mudar conforme o tempo)

const bycript = require("bycript");
const jwt = require("jsonwebtoken");

class AuthController {
    async login(req, res) {
        try {
            const { email, senha } = req.body;

            const usuario = await usuario.findOne({
                where: { email }
            });

            if (!usuario) {
                return res.status(401).json({ message: "Login Inválido" });
            }

            const senhaValida = await bycript.compare(
                senha,
                usuario.senha
            );

            if (!senhaValida) {
                return res.status(401).json({ message: "Senha Inválida" });
            }

            const token = jwt.sign(
                {
                    id: usuario.id,
                    email: usuario.email
                },
                process.env.JWT_SECRET,
                {
                    expiresIn: "1h"
                }
            );

            return res.status(200).json({
                message: "Login realizado com sucesso",
                token
            });
        } catch (error) {
            return res.status(500).json({
                message: "Erro interno no servidor",
                error: error.message
            });
        }
    }
}
