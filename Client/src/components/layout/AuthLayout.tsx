import React from 'react';
import { Link } from 'react-router-dom';
import { Sun, Moon } from 'lucide-react';
import { useThemeStore } from '@/stores/themeStore';
import SpatialScene4D from '@/components/ui/SpatialScene4D';

interface AuthLayoutProps {
  title: React.ReactNode;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const AuthBrandMark: React.FC = () => (
  <Link to="/" className="inline-flex items-center gap-2.5 w-fit select-none" aria-label="Artem home">
    <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-lime-accent to-emerald text-background font-display text-sm font-bold tracking-tight shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_2.5px_0_rgba(0,0,0,0.4)]">
      A
    </span>
    <span className="font-syne text-lg font-bold tracking-tight text-text-primary">
      Artem<span className="text-cyan">.</span>
    </span>
  </Link>
);

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  title,
  subtitle,
  children,
  footer,
}) => {
  const { theme, toggleTheme } = useThemeStore();

  return (
    <div className="min-h-screen flex flex-col bg-background text-text-primary">
      <div className="h-[2px] w-full bg-gradient-to-r from-cobalt via-cyan to-lime-accent shrink-0" />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2">
        {/* Left Editorial Column */}
        <aside className="hidden lg:flex flex-col justify-between p-10 xl:p-14 bg-surface border-r border-border">
          <AuthBrandMark />

          <div className="my-auto py-12 max-w-md">
            <p className="landing-mono-label text-gradient-lime-emerald font-semibold mb-5">
              INTERVIEW PREPARATION
            </p>
            <h2 className="font-display text-5xl xl:text-[3.75rem] font-bold tracking-[-0.035em] leading-[0.98] text-text-primary">
              Your next
              <br />
              <span className="font-syne text-gradient-cobalt-cyan">interview,</span>
              <br />
              <span className="font-editorial-serif text-lime-accent font-normal text-[1.08em]">
                rehearsed.
              </span>
            </h2>
            <p className="text-sm text-text-secondary max-w-[290px] leading-relaxed mt-5">
              Practice for your target role and review your feedback in one workspace.
            </p>

            <div className="mt-7 flex flex-wrap gap-2">
              <span className="badge-3d landing-mono-label px-2.5 py-1.5 rounded bg-cobalt/15 text-accent border border-cobalt/35">
                VOICE &amp; TEXT
              </span>
              <span className="badge-3d landing-mono-label px-2.5 py-1.5 rounded bg-cyan/15 text-cyan border border-cyan/35">
                CODING ARENA
              </span>
              <span className="badge-3d landing-mono-label px-2.5 py-1.5 rounded bg-amber-accent/15 text-amber-accent border border-amber-accent/35">
                RESUME AUDIT
              </span>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs text-text-secondary">
            <Link to="/privacy" className="hover:text-cyan transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-lime-accent transition-colors">
              Terms
            </Link>
          </div>
        </aside>

        {/* Right Form Column */}
        <main className="relative flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16 bg-background overflow-hidden">
          <SpatialScene4D variant="ambient" className="absolute inset-0 z-0 opacity-85" />
          <div className="w-full max-w-[380px] mx-auto relative z-10">
            <div className="flex items-center justify-between lg:justify-end mb-8 lg:mb-4">
              <div className="lg:hidden">
                <AuthBrandMark />
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="btn-3d btn-3d-secondary w-9 h-9 rounded-md border border-border-strong bg-surface hover:bg-surface-hover hover:border-cyan text-amber-accent inline-flex items-center justify-center"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-accent" />}
              </button>
            </div>

            <div>
              <h1 className="font-display text-3xl sm:text-[2.25rem] font-bold tracking-[-0.03em] leading-[1.06] text-text-primary">
                {title}
              </h1>
              <p className="text-sm text-text-secondary mt-2">{subtitle}</p>
            </div>

            <div className="border-t border-border my-6" />

            {children}

            {footer && <div className="mt-5">{footer}</div>}

            <div className="lg:hidden mt-10 pt-6 border-t border-border flex items-center gap-6 text-xs text-text-secondary">
              <Link to="/privacy" className="hover:text-cyan transition-colors">
                Privacy
              </Link>
              <Link to="/terms" className="hover:text-lime-accent transition-colors">
                Terms
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AuthLayout;
