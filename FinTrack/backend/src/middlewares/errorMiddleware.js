const Express = require('express');

const app = Express();

const errorMiddleware = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Erro interno do servidor';
    res.status(statusCode).json({ message });
};

class appError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;

    }}
 throw new appError(
    'Usuário não encontrado', 
    404);
    //erro de token
 throw new appError(
    'Token não fornecido',
    401);
 throw new appError(
    'Token inválido',
    401
 );


module.exports = { errorMiddleware, appError };