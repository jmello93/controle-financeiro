import { PrismaClient } from '@prisma/client';

// Instância única do PrismaClient (evita abrir várias conexões em dev com hot reload).
export const prisma = new PrismaClient();
