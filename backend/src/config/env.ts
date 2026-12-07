import 'dotenv/config';

// Centraliza a leitura das variáveis de ambiente e falha cedo se faltar algo essencial.
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variável de ambiente obrigatória não definida: ${name}`);
  }
  return value;
}

export const env = {
  DATABASE_URL: required('DATABASE_URL'),
  JWT_SECRET: process.env.JWT_SECRET ?? 'troque-este-segredo-em-producao',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? '7d',
  PORT: Number(process.env.PORT ?? 3333),
};
