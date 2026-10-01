const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

const index = require('./routes/index.js');
const AuthRoutes = require('./routes/AuthRoutes.js');
const userRoutes = require('./routes/userRoutes.js');
const productRoutes = require('./routes/productRoutes.js');
const favoriteRoutes = require('./routes/favoriteRoutes.js');
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api', index);
app.use('/api/auth', AuthRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/favorites', favoriteRoutes);

app.get('/', (req, res) => {
  res.send('Bem-vindo ao FinTrack API!');
});

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'UP' });
    });

    app.use((req, res) => {
        res.status(404).json({ message: 'Endpoint não encontrado' });
    });

    app.use((err, req, res, next) => {
        console.error(err.stack);
        res.status(500).json({ message: 'Erro interno do servidor' });
    });
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta http://localhost:${PORT}`);
});