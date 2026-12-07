import { Router } from 'express';
import { routeId } from '../utils/routeId';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest } from '../middlewares/auth';
import {
  transactionFiltersSchema,
  transactionSchema,
  updateTransactionSchema,
} from '../validation/schemas';

export const transactionsRouter = Router();

// Converte os valores Decimal do Prisma para number no JSON de resposta.
function serialize(transaction: {
  amount: { toNumber(): number };
  dueDate: Date;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...transaction,
    amount: transaction.amount.toNumber(),
    dueDate: transaction.dueDate.toISOString().slice(0, 10),
  };
}

// GET /api/transactions?type=DESPESA&categoryId=...&status=pendente&month=2026-12&search=aluguel
transactionsRouter.get('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const filters = transactionFiltersSchema.parse(req.query);

    const where: Record<string, unknown> = { userId: req.userId };
    if (filters.type) where.type = filters.type;
    if (filters.categoryId) where.categoryId = filters.categoryId;
    if (filters.status === 'pago') where.paid = true;
    if (filters.status === 'pendente') where.paid = false;
    if (filters.month) {
      const [year, month] = filters.month.split('-').map(Number);
      where.dueDate = {
        gte: new Date(Date.UTC(year, month - 1, 1)),
        lt: new Date(Date.UTC(year, month, 1)),
      };
    }
    if (filters.search) {
      where.description = { contains: filters.search, mode: 'insensitive' };
    }

    const transactions = await prisma.transaction.findMany({
      where,
      include: { category: { select: { id: true, name: true, color: true } } },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });

    res.json(transactions.map(serialize));
  } catch (err) {
    next(err);
  }
});

// GET /api/transactions/:id — detalhe de uma transação.
transactionsRouter.get('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const transaction = await prisma.transaction.findFirst({
      where: { id: routeId(req), userId: req.userId },
      include: { category: { select: { id: true, name: true, color: true } } },
    });
    if (!transaction) {
      res.status(404).json({ error: 'Transação não encontrada.' });
      return;
    }
    res.json(serialize(transaction));
  } catch (err) {
    next(err);
  }
});

// POST /api/transactions — cria uma transação.
transactionsRouter.post('/', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = transactionSchema.parse(req.body);

    // A categoria precisa pertencer ao usuário logado.
    const category = await prisma.category.findFirst({
      where: { id: data.categoryId, userId: req.userId },
    });
    if (!category) {
      res.status(400).json({ error: 'Categoria inválida.' });
      return;
    }

    const transaction = await prisma.transaction.create({
      data: {
        description: data.description,
        amount: data.amount,
        type: data.type,
        dueDate: new Date(`${data.dueDate}T00:00:00Z`),
        paid: data.paid,
        categoryId: data.categoryId,
        userId: req.userId!,
      },
      include: { category: { select: { id: true, name: true, color: true } } },
    });

    res.status(201).json(serialize(transaction));
  } catch (err) {
    next(err);
  }
});

// PUT /api/transactions/:id — atualiza uma transação.
transactionsRouter.put('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = updateTransactionSchema.parse(req.body);

    const existing = await prisma.transaction.findFirst({
      where: { id: routeId(req), userId: req.userId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Transação não encontrada.' });
      return;
    }

    if (data.categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: data.categoryId, userId: req.userId },
      });
      if (!category) {
        res.status(400).json({ error: 'Categoria inválida.' });
        return;
      }
    }

    const transaction = await prisma.transaction.update({
      where: { id: existing.id },
      data: {
        ...data,
        dueDate: data.dueDate ? new Date(`${data.dueDate}T00:00:00Z`) : undefined,
      },
      include: { category: { select: { id: true, name: true, color: true } } },
    });

    res.json(serialize(transaction));
  } catch (err) {
    next(err);
  }
});

// PATCH /api/transactions/:id/paid — marca como paga ou volta para pendente.
transactionsRouter.patch('/:id/paid', async (req: AuthenticatedRequest, res, next) => {
  try {
    const existing = await prisma.transaction.findFirst({
      where: { id: routeId(req), userId: req.userId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Transação não encontrada.' });
      return;
    }

    const transaction = await prisma.transaction.update({
      where: { id: existing.id },
      data: { paid: !existing.paid },
      include: { category: { select: { id: true, name: true, color: true } } },
    });

    res.json(serialize(transaction));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/transactions/:id — exclui uma transação.
transactionsRouter.delete('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const existing = await prisma.transaction.findFirst({
      where: { id: routeId(req), userId: req.userId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Transação não encontrada.' });
      return;
    }

    await prisma.transaction.delete({ where: { id: existing.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});
