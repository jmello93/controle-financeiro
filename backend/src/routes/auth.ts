import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { signToken } from '../utils/jwt';
import { loginSchema, registerSchema } from '../validation/schemas';

export const authRouter = Router();

// Categorias criadas automaticamente para todo usuário novo.
const DEFAULT_CATEGORIES = [
  { name: 'Moradia', color: '#6366f1' },
  { name: 'Alimentação', color: '#f59e0b' },
  { name: 'Transporte', color: '#0ea5e9' },
  { name: 'Contas fixas', color: '#ef4444' },
  { name: 'Lazer', color: '#ec4899' },
  { name: 'Salário', color: '#22c55e' },
  { name: 'Outros', color: '#64748b' },
];

// POST /api/auth/register — cria a conta e já devolve o token de acesso.
authRouter.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ error: 'Já existe uma conta com este e-mail.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        categories: { create: DEFAULT_CATEGORIES },
      },
    });

    res.status(201).json({
      token: signToken(user.id),
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login — valida as credenciais e devolve o token de acesso.
authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: 'E-mail ou senha incorretos.' });
      return;
    }

    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    if (!passwordOk) {
      res.status(401).json({ error: 'E-mail ou senha incorretos.' });
      return;
    }

    res.json({
      token: signToken(user.id),
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (err) {
    next(err);
  }
});
