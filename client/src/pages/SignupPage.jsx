import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Eye, EyeOff, Pencil, Play, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const PREVIEW_TIMESTAMPS = [
  { time: '00:45', title: 'Why long videos need chunking' },
  { time: '03:12', title: 'Key idea: summarize each chunk' },
  { time: '07:30', title: 'Combining summaries into chapters' },
  { time: '12:05', title: 'Takeaways and next steps' },
];

const FEATURE_ITEMS = [
  { icon: Clock, text: 'Click a timestamp to jump to that moment' },
  { icon: Pencil, text: 'Edit notes together and upvote the best ones' },
  { icon: Zap, text: 'Each video is summarized once, then cached' },
];

function getPasswordStrength(value) {
  if (!value) return 0;
  let score = 0;
  if (value.length >= 4) score += 1;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1;
  return Math.max(1, Math.min(4, score));
}

export default function SignupPage() {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [activeTimestamp, setActiveTimestamp] = useState(1);
  const [error, setError] = useState({
    name: '',
    email: '',
    password: '',
    agreed: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  function handleOAuthClick(provider) {
    addToast({
      message: `${provider} sign-up is a preview. Use email below to create your account.`,
      type: 'info',
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = { name: '', email: '', password: '', agreed: '' };
    let hasError = false;

    if (!name.trim()) {
      nextErrors.name = 'Enter your name.';
      hasError = true;
    }
    if (!email.trim()) {
      nextErrors.email = 'Enter your email.';
      hasError = true;
    }
    if (!password) {
      nextErrors.password = 'Create a password.';
      hasError = true;
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
      hasError = true;
    }
    if (!agreed) {
      nextErrors.agreed = 'Please agree to the Terms and Privacy Policy.';
      hasError = true;
    }

    setError(nextErrors);
    if (hasError) return;

    setIsLoading(true);
    const res = signup({
      username: name.trim(),
      email: email.trim(),
      password,
    });
    setIsLoading(false);

    if (!res.ok) {
      setError((prev) => ({ ...prev, email: res.error || 'Signup failed.' }));
      return;
    }

    addToast({ message: 'Account created! Welcome to VidNotes.', type: 'success' });
    navigate('/');
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-[#060913] flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-[1060px] rounded-2xl border border-[#1b2336] bg-[#0b101b] shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2">
        {/* Left Panel: Registration Form */}
        <div className="p-7 sm:p-10 lg:px-12 lg:py-11 flex flex-col justify-between bg-[#0a0f1a]">
          <div>
            {/* Brand */}
            <Link to="/" className="inline-flex items-center gap-2.5 group mb-7">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#16c47f] text-[#071510] shadow-sm transition group-hover:bg-[#1ad68b]">
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              </span>
              <span className="text-[15px] font-bold tracking-tight text-white">
                VidNotes
              </span>
            </Link>

            <h1 className="text-[26px] sm:text-[28px] font-bold text-white tracking-tight leading-tight">
              Create your account
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#8d9ab0]">
              Save your notes, edit them with others, and vote for the best summaries.
            </p>

            {/* Social Sign-Up Buttons */}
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
                  OR SIGN UP WITH EMAIL
                </span>
              </div>
            </div>

            {/* Email Signup Form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="signup-name"
                  className="block text-[13px] font-medium text-slate-200 mb-1.5"
                >
                  Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  className={`w-full rounded-lg border bg-[#0f1624] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#5c687e] focus:outline-none transition ${
                    error.name
                      ? 'border-rose-500/70 focus:border-rose-400'
                      : 'border-[#1f293d] focus:border-[#16c47f]'
                  }`}
                />
                {error.name && (
                  <p className="mt-1 text-xs text-rose-400">{error.name}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="signup-email"
                  className="block text-[13px] font-medium text-slate-200 mb-1.5"
                >
                  Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className={`w-full rounded-lg border bg-[#0f1624] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#5c687e] focus:outline-none transition ${
                    error.email
                      ? 'border-rose-500/70 focus:border-rose-400'
                      : 'border-[#1f293d] focus:border-[#16c47f]'
                  }`}
                />
                {error.email && (
                  <p className="mt-1 text-xs text-rose-400">{error.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="signup-password"
                  className="block text-[13px] font-medium text-slate-200 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    autoComplete="new-password"
                    className={`w-full rounded-lg border bg-[#0f1624] px-3.5 py-2.5 pr-10 text-[13.5px] text-white placeholder-[#5c687e] focus:outline-none transition ${
                      error.password
                        ? 'border-rose-500/70 focus:border-rose-400'
                        : 'border-[#1f293d] focus:border-[#16c47f]'
                    }`}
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

                {/* 4-segment Password Strength Bar */}
                <div className="mt-2.5 grid grid-cols-4 gap-1.5" aria-hidden="true">
                  {[1, 2, 3, 4].map((segment) => {
                    const active = password.length > 0 && segment <= strength;
                    return (
                      <span
                        key={segment}
                        className={`h-[3px] rounded-full transition-colors duration-200 ${
                          active ? 'bg-[#16c47f]' : 'bg-[#1e273a]'
                        }`}
                      />
                    );
                  })}
                </div>

                {error.password && (
                  <p className="mt-1.5 text-xs text-rose-400">{error.password}</p>
                )}
              </div>

              {/* Terms Checkbox */}
              <div className="pt-0.5">
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-600 bg-white accent-[#16c47f] cursor-pointer"
                  />
                  <span className="text-[12.5px] text-[#9aa6bc]">
                    I agree to the{' '}
                    <Link
                      to="#"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[#18c783] underline underline-offset-2 hover:text-[#2ae098]"
                    >
                      Terms
                    </Link>{' '}
                    and{' '}
                    <Link
                      to="#"
                      onClick={(e) => e.stopPropagation()}
                      className="text-[#18c783] underline underline-offset-2 hover:text-[#2ae098]"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>
                {error.agreed && (
                  <p className="mt-1 text-xs text-rose-400">{error.agreed}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-lg bg-[#16c47f] px-4 py-2.5 text-[14px] font-semibold text-[#06140e] shadow-sm transition hover:bg-[#1bd68c] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed mt-1"
              >
                {isLoading ? 'Creating account...' : 'Create account'}
              </button>
            </form>

            <p className="mt-5 text-center text-[13px] text-[#8d9ab0]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-medium text-[#18c783] hover:text-[#2ae098] underline-offset-2 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>

        {/* Right Panel: Value Proposition & Interactive Note Preview */}
        <div className="hidden lg:flex flex-col justify-center relative border-l border-[#192236] bg-[#0e1526] p-11 xl:p-12 overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(37,99,235,0.12),transparent_55%),radial-gradient(circle_at_25%_85%,rgba(22,196,127,0.08),transparent_50%)]" />

          <div className="relative z-10">
            <h2 className="text-[29px] xl:text-[31px] font-bold leading-[1.18] tracking-tight text-white">
              Turn any YouTube video into
              <span className="block text-[#18c783]">AI study notes</span>
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#94a3b8]">
              Timestamped notes you can edit together and revisit any time.
            </p>

            {/* Preview Card */}
            <div className="mt-7 rounded-xl border border-[#212c42] bg-[#0c1322]/95 p-5 shadow-lg">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563eb] via-[#1f8bd6] to-[#14b886] shadow-md">
                  <Play className="h-4 w-4 fill-white text-white ml-0.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[13.5px] font-semibold text-white leading-snug">
                    How map-reduce summarization works
                  </h3>
                  <p className="mt-0.5 text-[11.5px] text-[#7c8aa3]">
                    Notes generated from the transcript
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-1">
                {PREVIEW_TIMESTAMPS.map((item, idx) => {
                  const isActive = idx === activeTimestamp;
                  return (
                    <button
                      key={item.time}
                      type="button"
                      onClick={() => setActiveTimestamp(idx)}
                      className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                        isActive
                          ? 'bg-[#162138] border border-[#243352]'
                          : 'border border-transparent hover:bg-[#121b2e]'
                      }`}
                    >
                      <span className="font-mono text-[12px] font-medium tabular-nums text-[#18c783] shrink-0">
                        {item.time}
                      </span>
                      <span
                        className={`text-[13px] truncate ${
                          isActive ? 'text-white font-medium' : 'text-slate-300'
                        }`}
                      >
                        {item.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Feature Bullets */}
            <ul className="mt-7 space-y-3">
              {FEATURE_ITEMS.map(({ icon: Icon, text }) => (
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
