import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function SignupPage() {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const { addToast } = useToast();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newsletter, setNewsletter] = useState(true);
  const [error, setError] = useState({
    username: '',
    email: '',
    password: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    setError({ username: '', email: '', password: '' });

    let hasError = false;
    if (!username.trim()) {
      setError((prev) => ({ ...prev, username: 'Pick a username.' }));
      hasError = true;
    }
    if (!email.trim()) {
      setError((prev) => ({ ...prev, email: 'Enter your email.' }));
      hasError = true;
    }
    if (!password) {
      setError((prev) => ({ ...prev, password: 'Create a password.' }));
      hasError = true;
    } else if (password.length < 6) {
      setError((prev) => ({ ...prev, password: 'Password must be at least 6 characters.' }));
      hasError = true;
    }

    if (hasError) return;

    setIsLoading(true);
    const res = signup({ username: username.trim(), email: email.trim(), password });
    setIsLoading(false);

    if (!res.ok) {
      setError((prev) => ({ ...prev, email: res.error || 'Signup failed.' }));
      return;
    }

    addToast({ message: 'Account created! Welcome to VidNotes.', type: 'success' });
    navigate('/');
  }

  return (
    <div className="min-h-screen w-full bg-[#0a0a0a] overflow-hidden relative">
      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 bg-[#0f0f0f] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">

            <div className="flex flex-col justify-between p-8 lg:p-12">
              <div>
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                  <Link
                    to="/"
                    className="inline-flex items-center gap-2 text-white group"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400 group-hover:bg-emerald-500/30 transition">
                      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2m0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16" />
                      </svg>
                    </span>
                    <span className="text-sm font-bold text-white tracking-wider">VidNotes</span>
                  </Link>
                  <div className="text-xs text-slate-400">
                    Have an account?{' '}
                    <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-medium transition">
                      Sign in →
                    </Link>
                  </div>
                </div>

                <div className="mb-4">
                  <span className="font-mono text-[11px] text-emerald-400/90 tracking-wider">
                    // free for open source
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 tracking-tight">
                  Create your account
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mb-6">
                  Turn any YouTube video into AI notes in seconds. Set it up in about two minutes.
                </p>

                {/* Social sign-up buttons */}
                <div className="grid grid-cols-3 gap-2 mb-6">
                  <button
                    type="button"
                    className="flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:border-slate-700"
                  >
                    <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
                      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C-4.42 9.36 2.185 8.81 2.185 8.81 3.567 8.81 5.245 10 5.245 10 6.42 10.75 8.185 11.95 9.53 11.95 10.74 12.8 11.88 12.8 13.52 12.297 12.297 14.397 12 14.982 12 15.285 12 15.698 12 16.12 12 16.51 11.82 17.02 12.53 17.76 12.53 18.59 13.97 18.07 19.59 15.38 17.65 15.95 19.37 16.07 20.2 16.4 20.87 16.71 21.32 17.49 21.9 18.25 21.63 22.33 22.8 21.9 23.47 22.96 23.68 23.68 23.88 24.13 24.14 23.93 24 23.66 24 .297C12 .297 6.373 .297 .297 .297z"/>
                    </svg>
                    <span>GitHub</span>
                  </button>
                  <button
                    type="button"
                    className="flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:border-slate-700"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.75 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 22.02 8.55 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55.45 13.09.45 17.91c0 4.82 3.04 9.36 7.59 10.19z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 8.55 1 3.99 2.09 2.18 7.07h3.66c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    <span>Google</span>
                  </button>
                  <button
                    type="button"
                    className="flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:border-slate-700"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="#0A66C2">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
                    </svg>
                    <span>LinkedIn</span>
                  </button>
                </div>

                {/* Divider */}
                <div className="relative mb-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-800" />
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase tracking-wider">
                    <span className="bg-[#0f0f0f] px-2 text-slate-500 font-medium">or sign up with email</span>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1.5 uppercase tracking-wider font-semibold">
                      Username
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="vidnotes.dev/@username"
                        required
                        className={`w-full rounded-lg border px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none transition-all ${
                          error.username ? 'border-rose-500/60' : 'border-slate-800'
                        } bg-slate-900/80`}
                      />
                    </div>
                    {error.username && (
                      <p className="mt-1 text-[11px] text-rose-400">{error.username}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1.5 uppercase tracking-wider font-semibold">
                      Email
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        required
                        className={`w-full rounded-lg border px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none transition-all ${
                          error.email ? 'border-rose-500/60' : 'border-slate-800'
                        } bg-slate-900/80`}
                      />
                    </div>
                    {error.email && (
                      <p className="mt-1 text-[11px] text-rose-400">{error.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1.5 uppercase tracking-wider font-semibold">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="8+ characters. Or use a passphrase."
                        required
                        minLength={6}
                        className={`w-full rounded-lg border px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none transition-all pr-10 ${
                          error.password ? 'border-rose-500/60' : 'border-slate-800'
                        } bg-slate-900/80`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {error.password && (
                      <p className="mt-1 text-[11px] text-rose-400">{error.password}</p>
                    )}
                  </div>

                  <div className="flex items-start gap-2 pt-1">
                    <input
                      type="checkbox"
                      id="newsletter-chk"
                      checked={newsletter}
                      onChange={() => setNewsletter((prev) => !prev)}
                      className="mt-0.5 h-3.5 w-3.5 rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                    />
                    <label htmlFor="newsletter-chk" className="text-[11px] text-slate-400 leading-tight cursor-pointer">
                      Send me the changelog digest (every other Friday)
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-md shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-70 disabled:cursor-not-allowed active:scale-[0.98] mt-2"
                  >
                    {isLoading ? 'Creating...' : 'Create account →'}
                  </button>

                  <p className="pt-2 text-center text-[10px] text-slate-500 leading-relaxed">
                    By creating an account you agree to the{' '}
                    <Link to="#" className="text-emerald-400 hover:underline">Terms</Link>{' '}
                    and{' '}
                    <Link to="#" className="text-emerald-400 hover:underline">Acceptable Use Policy</Link>.
                  </p>
                </form>
              </div>
            </div>

            {/* Right Panel: Hero content */}
            <div className="hidden lg:block flex items-center justify-center">
              <div className="relative w-full max-w-md">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_#1e3a8a_0%,_#0f172a_100%)] rounded-2xl p-4 opacity-80" />
                <div className="relative rounded-2xl p-1 bg-gradient-to-br from-indigo-500 to-blue-600">
                  <div className="relative bg-slate-950/80 rounded-xl p-12 overflow-hidden">
                    <div className="mb-8">
                      <h3 className="text-3xl font-bold text-white mb-4 tracking-tight">
                        Turn any YouTube video into{' '}
                        <span className="text-emerald-400">AI study notes</span>
                      </h3>
                      <p className="text-sm text-slate-400 mb-8">
                        Generate timestamped notes, edit collaboratively, and
                        build a personal library of video knowledge.
                      </p>

                      {/* Stats */}
                      <div className="flex justify-between mb-8">
                        <div className="text-center">
                          <span className="text-2xl font-bold text-emerald-400 block">41s</span>
                          <span className="text-[10px] text-slate-500 uppercase tracking-wider">avg generation</span>
                        </div>
                        <div className="text-center">
                          <span className="text-2xl font-bold text-emerald-400 block">12k</span>
                          <span className="text-[10px] text-slate-500 uppercase tracking-wider">notes created</span>
                        </div>
                        <div className="text-center">
                          <span className="text-2xl font-bold text-emerald-400 block">0</span>
                          <span className="text-[10px] text-slate-500 uppercase tracking-wider">config needed</span>
                        </div>
                      </div>
                    </div>

                    {/* Code preview */}
                    <div className="rounded-lg border border-slate-800 bg-slate-900 overflow-hidden">
                      <div className="bg-slate-950 px-3 py-2 border-b border-slate-800 flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-rose-500/60" />
                        <div className="w-2.5 h-2.5 rounded-full bg-amber-500/60" />
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
                        <div className="ml-auto text-[10px] text-slate-500">/~acme-web → zsh</div>
                      </div>
                      <div className="p-4 font-mono text-[10px] text-slate-400 overflow-x-auto">
                        <div className="text-indigo-300">$ python vidnotes.py --url https://youtu.be/dQw4w9WgXcQ</div>
                        <div className="mt-1">- extracting transcript... <span className="text-emerald-300">DONE</span></div>
                        <div className="mt-1">- generating AI notes... <span className="text-emerald-300">COMPLETE</span></div>
                        <div className="mt-1">- timestamps found: <span className="text-emerald-300">12 sections</span></div>
                        <div className="mt-1 text-emerald-300">✓ notes ready</div>
                        <div className="mt-1">- view notes at <span className="text-emerald-300">/video/vid-abc123</span></div>
                        <div className="mt-1">$ █</div>
                      </div>
                      <div className="mt-4 text-[10px] text-slate-500 px-4">
                        Demo — nothing is sent. Paste any YouTube URL to generate notes.
                      </div>
                    </div>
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
