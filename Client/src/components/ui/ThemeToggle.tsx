import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '@/stores/themeStore';

export default function ThemeToggle({ className }: { className: string }) {
  const { theme, toggleTheme } = useThemeStore();
  const light = theme === 'light';
  const label = light ? 'Switch to dark mode' : 'Switch to light mode';
  const Icon = light ? Moon : Sun;

  return (
    <button type="button" className={`tooltip-trigger ${className}`} onClick={toggleTheme}
      aria-label={label} data-tooltip={label}>
      <Icon size={18} aria-hidden="true" />
    </button>
  );
}
