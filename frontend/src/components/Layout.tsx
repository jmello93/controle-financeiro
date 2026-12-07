import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const NAV = [
  { to: '/', label: 'Dashboard' },
  { to: '/transacoes', label: 'Transações' },
  { to: '/categorias', label: 'Categorias' },
  { to: '/relatorios', label: 'Relatórios' },
];

// Layout das páginas autenticadas: menu lateral + conteúdo.
export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout(): void {
    logout();
    navigate('/login');
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <aside className="w-60 shrink-0 bg-indigo-900 p-5 text-white">
        <h1 className="text-xl font-bold">Controle Financeiro</h1>
        <p className="mt-1 text-sm text-indigo-200">Olá, {user?.name}</p>

        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`rounded px-3 py-2 text-sm font-medium ${
                location.pathname === item.to ? 'bg-indigo-700' : 'hover:bg-indigo-800'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          className="mt-8 w-full rounded bg-indigo-700 px-3 py-2 text-sm font-medium hover:bg-indigo-600"
        >
          Sair
        </button>
      </aside>

      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  );
}
