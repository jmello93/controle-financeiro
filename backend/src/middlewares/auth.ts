import { NextFunction, Request, Response } from 'express';
import { verifyToken } from '../utils/jwt';

// Estende o Request do Express para carregar o usuário autenticado.
export interface AuthenticatedRequest extends Request {
  userId?: string;
}

// Bloqueia rotas sem um token JWT válido no header Authorization: Bearer <token>.
export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token de autenticação não informado.' });
    return;
  }

  try {
    const { userId } = verifyToken(header.slice('Bearer '.length));
    req.userId = userId;
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido ou expirado. Faça login novamente.' });
  }
}
