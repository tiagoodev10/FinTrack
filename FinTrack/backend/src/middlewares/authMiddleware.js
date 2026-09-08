const jwt = require('jsonwebtoken');


const authMiddleware = async (req, res, next) => {
    const authHeader = req.header.autorization;
    if (!authHeader) {
        return res.status(401).json({ message: 'Token não fornecido' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = decoded.id;
        next();
    } catch (error){
        return res.status(401).json({ message: 'Token inválido' });
    }
}
module.exports = authMiddleware;