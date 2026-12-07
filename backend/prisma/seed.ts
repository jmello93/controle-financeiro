import bcrypt from 'bcryptjs';
import { PrismaClient, TransactionType } from '@prisma/client';

const prisma = new PrismaClient();

// Popula o banco com um usuário de demonstração e dados realistas em reais.
// Para rodar: npm run seed
// Login de demonstração: demo@controlefinanceiro.com / 123456

const DEMO_USER = {
  name: 'Usuário Demonstração',
  email: 'demo@controlefinanceiro.com',
  password: '123456',
};

const CATEGORIES = [
  { name: 'Moradia', color: '#6366f1' },
  { name: 'Alimentação', color: '#f59e0b' },
  { name: 'Transporte', color: '#0ea5e9' },
  { name: 'Contas fixas', color: '#ef4444' },
  { name: 'Lazer', color: '#ec4899' },
  { name: 'Salário', color: '#22c55e' },
  { name: 'Saúde', color: '#14b8a6' },
  { name: 'Outros', color: '#64748b' },
];

interface SeedTransaction {
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  dueDate: string; // AAAA-MM-DD
  paid: boolean;
}

// Contas de dezembro/2026 (mês atual do seed) e de novembro/2026,
// para o gráfico de evolução ter mais de um mês de dados.
const TRANSACTIONS: SeedTransaction[] = [
  // --- Dezembro/2026 ---
  { description: 'Salário mensal', amount: 4500, type: 'RECEITA', category: 'Salário', dueDate: '2026-12-05', paid: true },
  { description: 'Freelance — site para cliente', amount: 800, type: 'RECEITA', category: 'Outros', dueDate: '2026-12-15', paid: true },
  { description: 'Aluguel', amount: 1500, type: 'DESPESA', category: 'Moradia', dueDate: '2026-12-05', paid: true },
  { description: 'Conta de luz', amount: 189.9, type: 'DESPESA', category: 'Contas fixas', dueDate: '2026-12-10', paid: true },
  { description: 'Internet', amount: 129.9, type: 'DESPESA', category: 'Contas fixas', dueDate: '2026-12-10', paid: true },
  { description: 'Supermercado', amount: 650, type: 'DESPESA', category: 'Alimentação', dueDate: '2026-12-08', paid: true },
  { description: 'Plano de saúde Unimed', amount: 420, type: 'DESPESA', category: 'Saúde', dueDate: '2026-12-15', paid: false },
  { description: 'Parcela do carro', amount: 950, type: 'DESPESA', category: 'Transporte', dueDate: '2026-12-13', paid: false },
  { description: 'Combustível', amount: 250, type: 'DESPESA', category: 'Transporte', dueDate: '2026-12-20', paid: false },
  { description: 'Cinema com amigos', amount: 85, type: 'DESPESA', category: 'Lazer', dueDate: '2026-12-18', paid: false },
  { description: 'Assinatura de streaming', amount: 39.9, type: 'DESPESA', category: 'Lazer', dueDate: '2026-12-22', paid: false },
  { description: 'Restaurante', amount: 120, type: 'DESPESA', category: 'Alimentação', dueDate: '2026-12-25', paid: false },
  // --- Novembro/2026 ---
  { description: 'Salário mensal', amount: 4500, type: 'RECEITA', category: 'Salário', dueDate: '2026-11-05', paid: true },
  { description: 'Aluguel', amount: 1500, type: 'DESPESA', category: 'Moradia', dueDate: '2026-11-05', paid: true },
  { description: 'Conta de luz', amount: 172.5, type: 'DESPESA', category: 'Contas fixas', dueDate: '2026-11-10', paid: true },
  { description: 'Supermercado', amount: 590, type: 'DESPESA', category: 'Alimentação', dueDate: '2026-11-08', paid: true },
  { description: 'Plano de saúde Unimed', amount: 420, type: 'DESPESA', category: 'Saúde', dueDate: '2026-11-15', paid: true },
  { description: 'Parcela do carro', amount: 950, type: 'DESPESA', category: 'Transporte', dueDate: '2026-11-13', paid: true },
];

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);

  const user = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: { name: DEMO_USER.name, passwordHash },
    create: { name: DEMO_USER.name, email: DEMO_USER.email, passwordHash },
  });

  // Limpa os dados antigos do usuário demo para o seed ser idempotente.
  await prisma.transaction.deleteMany({ where: { userId: user.id } });
  await prisma.category.deleteMany({ where: { userId: user.id } });

  const categories = await Promise.all(
    CATEGORIES.map((category) =>
      prisma.category.create({ data: { ...category, userId: user.id } }),
    ),
  );
  const categoryIdByName = new Map(categories.map((c) => [c.name, c.id]));

  await prisma.transaction.createMany({
    data: TRANSACTIONS.map((t) => ({
      description: t.description,
      amount: t.amount,
      type: t.type,
      dueDate: new Date(`${t.dueDate}T00:00:00Z`),
      paid: t.paid,
      categoryId: categoryIdByName.get(t.category)!,
      userId: user.id,
    })),
  });

  console.log(`Seed concluído: ${TRANSACTIONS.length} transações criadas.`);
  console.log(`Login demo: ${DEMO_USER.email} / ${DEMO_USER.password}`);
}

main()
  .catch((error) => {
    console.error('Erro no seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
