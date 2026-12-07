import axios from 'axios';

// Cliente HTTP da API. O token JWT fica no localStorage e é enviado
// automaticamente em todas as requisições autenticadas.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Se o token expirar, a API devolve 401: limpa a sessão e volta ao login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

// Tipos que espelham o que a API devolve.
export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'RECEITA' | 'DESPESA';
  dueDate: string; // AAAA-MM-DD
  paid: boolean;
  categoryId: string;
  category: Category;
}

export interface DashboardData {
  month: string;
  receitas: number;
  despesas: number;
  saldoPrevisto: number;
  receitasPagas: number;
  despesasPagas: number;
  saldoRealizado: number;
  expensesByCategory: { categoryId: string; name: string; color: string; total: number }[];
  monthly: { month: string; receitas: number; despesas: number }[];
  upcoming: Transaction[];
}

export interface MonthlyReport {
  month: string;
  resumo: {
    receitas: number;
    despesas: number;
    saldo: number;
    receitasPagas: number;
    despesasPagas: number;
    pendentes: number;
  };
  porCategoria: { categoryId: string; name: string; color: string; receitas: number; despesas: number }[];
  transacoes: Transaction[];
}
