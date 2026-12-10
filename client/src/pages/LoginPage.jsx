import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookmarkCheck, Eye, EyeOff, Play, Sparkles, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const HIGHLIGHTS = [
  { icon: BookmarkCheck, text: 'Pick up right where you paused in your saved videos' },
  { icon: TrendingUp, text: 'Track reviewed sections across every lecture' },
  { icon: Sparkles, text: 'Quiz yourself with instant flashcards from your notes' },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { addToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  function handleOAuthClick(provider) {
    addToast({
      message: `${provider} sign-in is a preview. Use email below to log in.`,
      type: 'info',
    });
  }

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
    <div className="min-h-screen w-full bg-[#060913] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-[1060px] rounded-2xl border border-[#1b2336] bg-[#0b101b] shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2">
        {/* Left Panel: Login Form */}
        <div className="p-7 sm:p-10 lg:px-12 lg:py-11 flex flex-col justify-between bg-[#0a0f1a]">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5 group mb-7">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#16c47f] text-[#071510] shadow-sm transition group-hover:bg-[#1ad68b]">
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              </span>
              <span className="text-[15px] font-bold tracking-tight text-white">
                VidNotes
              </span>
            </Link>

            <h1 className="text-[26px] sm:text-[28px] font-bold text-white tracking-tight leading-tight">
              Welcome back
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#8d9ab0]">
              Sign in to access your saved videos, study progress, and community notes.
            </p>

            {/* Social Sign-In Buttons */}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleOAuthClick('GitHub')}
                className="flex items-center justify-center gap-2 rounded-lg border border-[#1f293d] bg-[#101726] px-4 py-2.5 text-[13px] font-medium text-slate-200 transition hover:bg-[#161f33] hover:border-[#2e3c59]"
              >
                <span className="font-mono text-xs text-slate-300 tracking-tighter">&lt;&gt;</span>
                <span>GitHub</span>
              </button>
              <button
                type="button"
                onClick={() => handleOAuthClick('Google')}
                className="flex items-center justify-center gap-2 rounded-lg border border-[#1f293d] bg-[#101726] px-4 py-2.5 text-[13px] font-medium text-slate-200 transition hover:bg-[#161f33] hover:border-[#2e3c59]"
              >
                <span className="text-[13px] font-bold text-white">G</span>
                <span>Google</span>
              </button>
            </div>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#1b2436]" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-[#0a0f1a] px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-[#7c89a0]">
                  OR SIGN IN WITH EMAIL
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[13px] font-medium text-slate-200 mb-1.5"
                >
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full rounded-lg border border-[#1f293d] bg-[#0f1624] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#5c687e] focus:border-[#16c47f] focus:outline-none transition"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[13px] font-medium text-slate-200 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="w-full rounded-lg border border-[#1f293d] bg-[#0f1624] px-3.5 py-2.5 pr-10 text-[13.5px] text-white placeholder-[#5c687e] focus:border-[#16c47f] focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#69768d] hover:text-slate-300 transition"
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
                className="w-full rounded-lg bg-[#16c47f] px-4 py-2.5 text-[14px] font-semibold text-[#06140e] shadow-sm transition hover:bg-[#1bd68c] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed mt-2"
              >
                {isLoading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <p className="mt-5 text-center text-[13px] text-[#8d9ab0]">
              Don&apos;t have an account?{' '}
              <Link
                to="/signup"
                className="font-medium text-[#18c783] hover:text-[#2ae098] underline-offset-2 hover:underline"
              >
                Create account
              </Link>
            </p>
          </div>
        </div>

        {/* Right Panel: Study Progress Preview */}
        <div className="hidden lg:flex flex-col justify-center relative border-l border-[#192236] bg-[#0e1526] p-11 xl:p-12 overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(37,99,235,0.12),transparent_55%),radial-gradient(circle_at_25%_85%,rgba(22,196,127,0.08),transparent_50%)]" />

          <div className="relative z-10">
            <h2 className="text-[29px] xl:text-[31px] font-bold leading-[1.18] tracking-tight text-white">
              Continue learning from
              <span className="block text-[#18c783]">your video library</span>
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#94a3b8]">
              Revisit your timestamped notes, track reviewed sections, and test your recall.
            </p>

            <div className="mt-7 rounded-xl border border-[#212c42] bg-[#0c1322]/95 p-5 shadow-lg space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#18c783]">
                  Recent Study Progress
                </span>
                <span className="rounded-full bg-[#16c47f]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#18c783]">
                  75% complete
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  { title: 'React Hooks in 100 Seconds', progress: '3 / 4 notes', pct: 75 },
                  { title: 'MongoDB Schema Design', progress: '2 / 3 notes', pct: 67 },
                  { title: 'Node.js & Express API', progress: '3 / 3 notes', pct: 100 },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-lg border border-[#1d2840] bg-[#10182b] p-3"
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-200 truncate pr-2">
                        {item.title}
                      </span>
                      <span className="text-[#18c783] font-mono shrink-0">
                        {item.progress}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#1b253b] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#16c47f]"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <ul className="mt-7 space-y-3">
              {HIGHLIGHTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-[13px] text-[#cbd5e1]">
                  <Icon className="h-4 w-4 shrink-0 text-[#18c783]" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
