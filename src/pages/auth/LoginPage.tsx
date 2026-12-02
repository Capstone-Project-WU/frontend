import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { FormField } from '@/src/components/forms/FormField';
import { useAppContext } from '@/src/hooks/useAuth';
import { ROLE_LABELS } from '@/src/utils/formatters';

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'University email is required')
    .email('Enter a valid university email address'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login, loginAsUser, allUsers } = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ||
    '/';

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'apdo.admin@western.edu.kh',
      password: '',
      remember: true,
    },
  });

  const handleSubmit = form.handleSubmit((values) => {
    setAuthError(null);
    const result = login(values.email, values.password, values.remember);
    if (!result.ok) {
      setAuthError(result.error ?? 'Unable to sign in.');
      return;
    }
    navigate(redirectTo, { replace: true });
  });

  const handleQuickLogin = (userId: string) => {
    setAuthError(null);
    loginAsUser(userId);
    navigate(redirectTo, { replace: true });
  };

  const quickUsers = allUsers.filter((u) => u.isActive).slice(0, 3);

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F8FAFC] text-[#1E293B]">
      {/* Left Institutional Panel */}
      <section className="hidden lg:flex lg:col-span-6 flex-col justify-between bg-[#2E3192] text-white p-12 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1.5">
            <img
              src="/assets/aistudio/Picture1_e37dfec8.png"
              alt="Western University Crest"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="font-heading text-base font-bold tracking-tight text-white">
              Western University
            </p>
            <p className="text-xs text-[#8FD3EA]">
              Phnom Penh · Cambodia
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-5">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#FFF001]">
            Academic Planning &amp; Operations Office
          </p>
          <h1 className="font-heading text-4xl font-bold leading-tight tracking-tight text-white">
            University Timetable &amp; Scheduling Operations
          </h1>
          <p className="text-sm leading-relaxed text-slate-200">
            Coordinate campuses, rooms, lecturers, class sessions, conflict
            checks, and Dean verification from a single operational workspace.
          </p>
        </div>

        <div className="relative z-10 border-t border-white/15 pt-6 grid grid-cols-3 gap-6 text-xs">
          <div>
            <p className="font-semibold text-white">4 Campuses</p>
            <p className="mt-1 text-slate-300 leading-relaxed">
              Toul Kork, Steung Meanchey, Chbar Ampov &amp; Sensok
            </p>
          </div>
          <div>
            <p className="font-semibold text-white">4 Teaching Shifts</p>
            <p className="mt-1 text-slate-300 leading-relaxed">
              Morning, Afternoon, Evening &amp; Weekend schedules
            </p>
          </div>
          <div>
            <p className="font-semibold text-white">Role-Based Access</p>
            <p className="mt-1 text-slate-300 leading-relaxed">
              APDO Admin, Faculty Deans &amp; Lecturers
            </p>
          </div>
        </div>
      </section>

      {/* Right Sign-In Panel */}
      <main className="lg:col-span-6 flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[440px] space-y-6">
          {/* Mobile Brand Header */}
          <div className="flex items-center gap-3 lg:hidden">
            <img
              src="/assets/aistudio/Picture1_e37dfec8.png"
              alt="Western University"
              className="h-11 w-11 object-contain"
            />
            <div>
              <p className="font-heading text-base font-bold text-slate-900">
                Western University
              </p>
              <p className="text-xs text-slate-500">
                APDO Operations Management
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-heading text-2xl font-bold tracking-tight text-slate-900">
                Sign in to APDO
              </h2>
              <p className="text-sm text-slate-500">
                Enter your university credentials to access timetable management.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField
                label="University Email"
                htmlFor="login-email"
                required
                error={form.formState.errors.email?.message}
              >
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="apdo.admin@western.edu.kh"
                    className="h-10 pl-9 bg-white"
                    {...form.register('email')}
                  />
                </div>
              </FormField>

              <FormField
                label="Password"
                htmlFor="login-password"
                required
                hint="Demo password for all staff accounts: western2026"
                error={form.formState.errors.password?.message}
              >
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="h-10 pl-9 pr-10 bg-white"
                    {...form.register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3192]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </FormField>

              <div className="flex items-center justify-between pt-0.5">
                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[#2E3192] rounded"
                    {...form.register('remember')}
                  />
                  <span>Keep me signed in</span>
                </label>

                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-xs font-medium text-[#2E3192] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3192] rounded"
                >
                  Forgot password?
                </button>
              </div>

              <Button
                type="submit"
                className="w-full h-10 bg-[#2E3192] text-white hover:bg-[#2E3192]/90 font-medium"
              >
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="mx-3 shrink-0 text-[11px] font-medium text-slate-400">
                Quick Demo Access
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <div className="space-y-2">
              {quickUsers.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleQuickLogin(user.id)}
                  className="group flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left transition-colors hover:border-[#2E3192]/40 hover:bg-[#2E3192]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3192]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#2E3192] text-xs font-semibold text-white">
                      {user.avatarInitials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {user.fullName} ·{' '}
                        <span className="font-medium text-[#2E3192]">
                          {ROLE_LABELS[user.role]}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#2E3192]" />
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-xs text-slate-500">
            Western University Cambodia · Academic Planning &amp; Operations Office
          </p>
        </div>
      </main>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Password Assistance</DialogTitle>
            <DialogDescription>
              Staff accounts are managed by the Western University APDO IT Support
              desk. For this preview environment, use password{' '}
              <span className="font-mono font-semibold text-slate-900">
                western2026
              </span>{' '}
              or click any Quick Demo Access account.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setForgotOpen(false)}
            >
              Close
            </Button>
            <Button
              type="button"
              className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
              onClick={() => {
                form.setValue('password', 'western2026');
                setAuthError(null);
                setForgotOpen(false);
              }}
            >
              Fill Demo Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
