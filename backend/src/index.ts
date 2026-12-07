import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { authMiddleware } from './middlewares/auth';
import { errorHandler } from './middlewares/errorHandler';
import { authRouter } from './routes/auth';
import { categoriesRouter } from './routes/categories';
import { dashboardRouter } from './routes/dashboard';
import { reportsRouter } from './routes/reports';
import { transactionsRouter } from './routes/transactions';

const app = express();

app.use(cors());
app.use(express.json());

// Checagem rápida de saúde da API.
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
// Tudo abaixo exige token JWT.
app.use('/api/categories', authMiddleware, categoriesRouter);
app.use('/api/transactions', authMiddleware, transactionsRouter);
app.use('/api/dashboard', authMiddleware, dashboardRouter);
app.use('/api/reports', authMiddleware, reportsRouter);

// 404 para rotas desconhecidas.
app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`API rodando em http://localhost:${env.PORT}`);
});
