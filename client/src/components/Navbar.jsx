import { Link, NavLink, useLocation } from 'react-router-dom';
import { BookOpenText, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotes } from '../context/NotesContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { backendHealth } = useNotes();
  const location = useLocation();

  // Hide the global navbar on auth pages so they have a clean full-screen layout
  if (location.pathname === '/login' || location.pathname === '/signup') {
    return null;
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-500/30">
              <BookOpenText className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">VidNotes</span>
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`
              }
            >
              Explore
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="hidden items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 text-xs font-medium text-slate-300 md:inline-flex"
            title={`API status · DB ${backendHealth.db}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backendHealth.loading
                  ? 'animate-pulse bg-amber-400'
                  : backendHealth.connected
                    ? 'bg-emerald-400'
                    : 'bg-rose-500'
              }`}
            />
            <span>
              {backendHealth.loading
                ? 'Checking backend...'
                : backendHealth.connected
                  ? 'Backend connected'
                  : 'Backend offline'}
            </span>
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-sm text-slate-200">
                <User className="h-4 w-4 text-indigo-400" />
                <span className="max-w-[120px] truncate">{user.username}</span>
              </span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:border-slate-700 hover:bg-slate-900 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-900 hover:text-white"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
