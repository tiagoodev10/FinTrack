const ValidationUser = (req, res, next) => {
    const { name, email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ message: 'Login e senha são obrigatórios' });
    }
    if(!email.includes('@')) {
        return res.status(400).json({ message: 'Email inválido' });
    }
    if (password.length < 8) {
        return res.status(400).json({ message: 'Senha deve ter no mínimo 8 caracteres' });
    }
}
next();