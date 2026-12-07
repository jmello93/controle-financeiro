# Controle Financeiro

Sistema web de **controle financeiro pessoal** — contas a pagar e a receber — com
login, dashboard com gráficos, cadastro de transações e categorias, e relatório
mensal. Projeto de portfólio full stack.

![Stack](https://img.shields.io/badge/Node.js-20+-339933?logo=node.js&logoColor=white)
![Stack](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Stack](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Stack](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)

## O que o sistema faz

- **Autenticação com JWT** — cadastro e login, com senha armazenada em hash bcrypt.
- **Dashboard** — receitas, despesas e saldo do mês, gráfico de barras dos últimos
  6 meses, gráfico de pizza de despesas por categoria e próximas contas a vencer.
- **Transações** — criar, editar, excluir e marcar como paga/pendente, com filtros
  por mês, tipo, categoria, status e busca por descrição.
- **Categorias** — criar e excluir categorias personalizadas, cada uma com uma cor
  usada nos gráficos.
- **Relatório mensal** — resumo do mês, totais por categoria e listagem completa
  das transações.

## Stack

| Camada | Tecnologias |
| ------ | ----------- |
| Back-end | Node.js, TypeScript, Express, Prisma ORM, PostgreSQL, JWT, bcrypt, Zod |
| Front-end | React, TypeScript, Vite, React Router, Tailwind CSS, Recharts, Axios |
| Banco | PostgreSQL 16 (via Docker Compose) |

## Estrutura do projeto

```
controle-financeiro/
├── docker-compose.yml      # PostgreSQL para desenvolvimento
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma   # modelos: User, Category, Transaction
│   │   └── seed.ts         # usuário demo + dados de exemplo em BRL
│   └── src/
│       ├── config/         # variáveis de ambiente
│       ├── lib/            # cliente Prisma
│       ├── middlewares/    # autenticação JWT e tratamento de erros
│       ├── routes/         # auth, categories, transactions, dashboard, reports
│       ├── utils/          # geração e verificação do token JWT
│       ├── validation/     # schemas de validação com Zod
│       └── index.ts        # ponto de entrada da API
└── frontend/
    └── src/
        ├── components/     # Layout e formulário de transação
        ├── contexts/       # AuthContext (sessão do usuário)
        ├── pages/          # Login, Cadastro, Dashboard, Transações, Categorias, Relatórios
        ├── services/       # cliente Axios + tipos da API
        └── utils/          # formatação de valores (BRL) e datas
```

## Como rodar localmente

### Pré-requisitos

- Node.js 20+ e npm
- Docker e Docker Compose (para o banco de dados)

### 1. Subir o banco de dados

```bash
docker compose up -d
```

### 2. Back-end

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev   # cria as tabelas
npm run seed             # cria o usuário demo com dados de exemplo
npm run dev              # API em http://localhost:3333
```

### 3. Front-end

```bash
cd frontend
npm install
npm run dev              # app em http://localhost:5173
```

### Login de demonstração

| Campo | Valor |
| ----- | ----- |
| E-mail | `demo@controlefinanceiro.com` |
| Senha | `123456` |

O usuário demo já vem com categorias e transações de exemplo (aluguel, salário,
conta de luz, supermercado etc.) para os meses de novembro e dezembro de 2026.

## API — endpoints

Base: `http://localhost:3333/api`. Rotas marcadas com 🔒 exigem o header
`Authorization: Bearer <token>`.

### Autenticação

| Método | Rota | Descrição |
| ------ | ---- | --------- |
| POST | `/auth/register` | Cria a conta e devolve o token |
| POST | `/auth/login` | Valida as credenciais e devolve o token |

### Transações 🔒

| Método | Rota | Descrição |
| ------ | ---- | --------- |
| GET | `/transactions` | Lista com filtros: `type`, `categoryId`, `status` (pago/pendente), `month` (AAAA-MM), `search` |
| GET | `/transactions/:id` | Detalhe de uma transação |
| POST | `/transactions` | Cria uma transação |
| PUT | `/transactions/:id` | Atualiza uma transação |
| PATCH | `/transactions/:id/paid` | Alterna pago/pendente |
| DELETE | `/transactions/:id` | Exclui uma transação |

### Categorias 🔒

| Método | Rota | Descrição |
| ------ | ---- | --------- |
| GET | `/categories` | Lista as categorias do usuário |
| POST | `/categories` | Cria uma categoria |
| DELETE | `/categories/:id` | Exclui (só se não tiver transações) |

### Dashboard e relatórios 🔒

| Método | Rota | Descrição |
| ------ | ---- | --------- |
| GET | `/dashboard?month=AAAA-MM` | Totais do mês, despesas por categoria, evolução de 6 meses e próximas contas |
| GET | `/reports/monthly?month=AAAA-MM` | Relatório mensal completo |

### Exemplo de corpo (criar transação)

```json
{
  "description": "Aluguel",
  "amount": 1500,
  "type": "DESPESA",
  "categoryId": "uuid-da-categoria",
  "dueDate": "2026-12-05",
  "paid": false
}
```

## Prints

Para adicionar prints ao README, rode o projeto, tire capturas do dashboard e da
página de transações e salve em `docs/prints/`. Depois referencie assim:

```md
![Dashboard](docs/prints/dashboard.png)
![Transações](docs/prints/transacoes.png)
```

## Scripts úteis

```bash
# Back-end
npm run dev        # API em modo desenvolvimento (tsx watch)
npm run build      # compila TypeScript para dist/
npm start          # roda a versão compilada
npm run seed       # recria os dados de demonstração

# Front-end
npm run dev        # Vite em modo desenvolvimento
npm run build      # build de produção (tsc + vite build)
npm run preview    # serve o build de produção
```

## Licença

MIT — sinta-se à vontade para usar este projeto como base para o seu.
