import { Router } from 'express';
import { routeId } from '../utils/routeId';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest } from '../middlewares/auth';
import { categorySchema } from '../validation/schemas';

export const categoriesRouter = Router();

// GET /api/categories — lista as categorias do usuário logado.
categoriesRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { userId: req.userId },
      orderBy: { name: 'asc' },
    });
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

// POST /api/categories — cria uma categoria.
categoriesRouter.post('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = categorySchema.parse(req.body);

    const category = await prisma.category.create({
      data: { ...data, color: data.color ?? '#6366f1', userId: req.userId! },
    });
    res.status(201).json(category);
  } catch (err) {
    // P2002 = violação de unique (categoria com o mesmo nome já existe).
    if ((err as { code?: string }).code === 'P2002') {
      res.status(409).json({ error: 'Já existe uma categoria com este nome.' });
      return;
    }
    next(err);
  }
});

// DELETE /api/categories/:id — remove a categoria (só se não tiver transações).
categoriesRouter.delete('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const category = await prisma.category.findFirst({
      where: { id: routeId(req), userId: req.userId },
    });

    if (!category) {
      res.status(404).json({ error: 'Categoria não encontrada.' });
      return;
    }

    const transactionCount = await prisma.transaction.count({
      where: { categoryId: category.id },
    });
    if (transactionCount > 0) {
      res.status(400).json({ error: 'Não é possível excluir uma categoria com transações.' });
      return;
    }

    await prisma.category.delete({ where: { id: category.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
