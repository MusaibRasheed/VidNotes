import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bookmark, LogOut, Play, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotes } from '../context/NotesContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { backendHealth, bookmarkedIds } = useNotes();
  const location = useLocation();

  // Hide the global navbar on auth pages so they have a clean full-screen layout
  if (location.pathname === '/login' || location.pathname === '/signup') {
    return null;
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#192236] bg-[#060913]/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 text-white group">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#16c47f] text-[#071510] shadow-sm transition group-hover:bg-[#1ad68b]">
              <Play className="h-4 w-4 fill-current ml-0.5" />
            </span>
            <span className="text-lg font-bold tracking-tight">VidNotes</span>
          </Link>

          <nav className="flex items-center gap-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#131b2e] text-white border border-[#22304d]'
                    : 'text-slate-400 hover:bg-[#0e1526] hover:text-slate-200 border border-transparent'
                }`
              }
            >
              Explore
            </NavLink>
            <NavLink
              to="/library"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#131b2e] text-white border border-[#22304d]'
                    : 'text-slate-400 hover:bg-[#0e1526] hover:text-slate-200 border border-transparent'
                }`
              }
            >
              <Bookmark className="h-3.5 w-3.5 text-[#18c783]" />
              <span>My Library</span>
              {bookmarkedIds.length > 0 && (
                <span className="rounded-full bg-[#16c47f]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#18c783]">
                  {bookmarkedIds.length}
                </span>
              )}
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="hidden items-center gap-2 rounded-full border border-[#1f293d] bg-[#0d1424] px-3 py-1 text-xs font-medium text-slate-300 md:inline-flex"
            title={`API status · DB ${backendHealth.db}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backendHealth.loading
                  ? 'animate-pulse bg-amber-400'
                  : backendHealth.connected
                    ? 'bg-[#16c47f]'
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
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1f293d] bg-[#0e1526] px-3 py-1.5 text-sm text-slate-200">
                <User className="h-4 w-4 text-[#18c783]" />
                <span className="max-w-[120px] truncate">{user.username}</span>
              </span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1f293d] px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:border-[#2e3c59] hover:bg-[#101726] hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-[#0e1526] hover:text-white"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-[#16c47f] px-3.5 py-1.5 text-sm font-semibold text-[#06140e] shadow-sm transition hover:bg-[#1bd68c]"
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
