import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { addToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsLoading(true);
    const res = login({ email, password });
    setIsLoading(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    addToast({ message: 'Welcome back! You are logged in.', type: 'success' });
    navigate('/');
  }

  return (
    <div className="min-h-screen w-full bg-slate-950 overflow-hidden relative">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 right-0 w-full h-full bg-[radial-gradient(circle_at_80%_20%,_#1e3a8a_0%,_transparent_50%)] opacity-60" />
        <div className="absolute top-1/2 right-1/4 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute top-1/4 right-1/3 w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[100px]" />
        <div className="absolute top-1/3 right-1/5 w-96 h-96 border border-indigo-500/20 rounded-full opacity-30 animate-pulse" />
        <div className="absolute top-1/3 right-1/5 w-72 h-72 border border-blue-500/10 rounded-full opacity-20" />
      </div>

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 bg-slate-900/50 border border-slate-800/50 rounded-3xl p-8 lg:p-12 backdrop-blur-xl shadow-2xl">

            <div className="flex flex-col justify-center lg:justify-start min-h-[400px]">
              <div className="mb-8">
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 text-white"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-500/30">
                    <Mail className="h-4 w-4 text-white" />
                  </span>
                  <span className="text-xl font-bold text-white tracking-tight">VidNotes</span>
                </Link>
              </div>

              <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">
                Sign in
              </h2>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="example@gmail.com"
                      required
                      autoComplete="email"
                      className="w-full rounded-xl border border-slate-700 bg-white/5 px-4 py-3 pl-11 pr-4 text-sm text-white placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-medium text-slate-300">
                      Password
                    </label>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      minLength={6}
                      autoComplete="current-password"
                      className="w-full rounded-xl border border-slate-700 bg-white/5 px-4 py-3 pl-11 pr-10 text-sm text-white placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-900/20 px-3 py-2 text-xs text-rose-400">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98]"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Signing in...
                    </span>
                  ) : (
                    'Sign in'
                  )}
                </button>

                <button
                  type="button"
                  className="w-full rounded-xl border border-slate-700 bg-white/5 px-4 py-3 flex items-center justify-center gap-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white border-transparent hover:border-indigo-500/50"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.75 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 22.02 8.55 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55.45 13.09.45 17.91c0 4.82 3.04 9.36 7.59 10.19z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 8.55 1 3.99 2.09 2.18 7.07h3.66c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                  Continue with Google
                </button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-slate-800/50"></span>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-2 bg-slate-900/50 text-slate-500">or</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="mt-3 w-full rounded-xl border border-slate-700 bg-white/5 px-4 py-3 flex items-center justify-center gap-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white border-transparent hover:border-indigo-500/50"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24"><path fill="#3b5998" d="M22 12c0-5.52-4.48-10-10-10H9c-1.79 0-3.42.81-4.59 2.07C2.54 5.76 1 9.37 1 14.19c0 2.86 1.25 5.32 3.1 7.08.15.14.34.25.55.34.37.17.77.28 1.21.28.51 0 .99-.16 1.41-.42l1.62-1.29c-.35-.22-.61-.56-.75-.96-.22-.59-.32-1.21-.32-1.87v-1.93h2.58c.15 0 .31-.01.46-.04.25-.07.49-.2.72-.37l2.14-1.61c.46-.36.72-1.03.72-1.78 0-.93-.17-1.63-.49-2.16-.41-.66-1.07-1.04-1.88-1.04-1.29 0-2.31.89-2.51 2.08h-3c-.12 0-.24.03-.35.05v2.37h-1.28c-.33 0-.66.03-.98.11-.25.05-.48.14-.71.23-.29.13-.52.31-.75.53-.23.22-.43.48-.6.76s-.3.57-.3.91c0 .33.08.64.22.91.14.28.35.51.61.69.31.22.68.37 1.09.44v2.85c0 .13.03.25.05.37l2.63-2.06c-.02-.02-.05-.03-.07-.05-.09-.08-.15-.18-.21-.28-.08-.13-.14-.27-.19-.42s-.06-.31-.06-.47c0-.37.11-.71.29-1.01.19-.31.45-.57.76-.75.43-.25.92-.38 1.44-.38.33 0 .65.03.97.08l1.15.28c.14.03.27.09.38.17.17.13.3.29.39.48s.08.41.08.65c0 .49-.2.92-.56 1.22-.44.37-.96.61-1.53.69-.37.05-.74.08-1.11.08h-3v-2.73h2.98c.31 0 .61.02.9.06.34.06.65.15.92.26.39.16.72.37.98.61.23.21.42.47.58.75.16.28.28.61.35.98.07.37.07.75-.02 1.11h-3v2.85h3c.34 0 .67.02.98.06.42.05.82.14 1.18.29.52.21.97.51 1.32.88.45.48.8 1.04 1.04 1.67.22.58.34 1.22.34 1.9 0 2.86-1.54 5.27-3.86 6.95-.25.19-.53.34-.82.46-.39.17-.81.26-1.24.26-.65 0-1.26-.11-1.82-.33-.79-.31-1.48-.77-2.03-1.37-.54-.6-.97-1.31-1.28-2.09-.31-.79-.47-1.63-.47-2.51 0-1.12.22-2.18.6-3.16.4-1.04.98-1.96 1.72-2.74.82-.88 1.82-1.53 2.94-1.95 1.02-.39 2.12-.6 3.28-.6 1.02 0 2 .16 2.93.47.88.29 1.71.68 2.47 1.17l1.14-.89c-.99-.62-1.79-1.41-2.37-2.32-.42-.65-.71-1.37-.85-2.13-.13-.75-.2-1.54-.2-2.35 0-.78.07-1.53.2-2.25z"/></svg>
                  Continue with Facebook
                </button>
              </form>
            </div>

            <div className="hidden lg:block flex items-center justify-center">
              <div className="relative w-full max-w-md">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_#1e3a8a_0%,_#0f172a_100%)] rounded-2xl p-4 opacity-80" />
                <div className="relative rounded-2xl p-1 bg-gradient-to-br from-indigo-500 to-blue-600">
                  <div className="relative bg-slate-950/80 rounded-xl p-12 overflow-hidden">
                    <div className="relative mx-auto w-32 h-32 mb-6">
                      <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-xl animate-pulse" />
                      <svg className="relative z-10 w-20 h-20 text-blue-400 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <circle cx="12" cy="10" r="2" fill="currentColor" />
                      </svg>
                    </div>

                    <div className="space-y-3 text-center">
                      <div className="flex items-center justify-center gap-2 text-slate-300 text-sm">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>System online</span>
                      </div>
                      <div className="flex items-center justify-center gap-2 text-slate-400 text-xs">
                        <span className="w-1 h-1 rounded-full bg-indigo-400 animate-pulse" style={{ animationDelay: '200ms' }} />
                        <span className="w-1 h-1 rounded-full bg-indigo-400 animate-pulse" style={{ animationDelay: '400ms' }} />
                        <span className="w-1 h-1 rounded-full bg-indigo-400 animate-pulse" style={{ animationDelay: '600ms' }} />
                      </div>
                    </div>

                    <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: `
                      linear-gradient(90deg, transparent 49%, rgba(99, 102, 241, 0.1) 50%, transparent 51%),
                      linear-gradient(180deg, transparent 49%, rgba(99, 102, 241, 0.1) 50%, transparent 51%)
                    `, backgroundSize: '40px 40px' }} />
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
