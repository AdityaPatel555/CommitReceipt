import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import type { Theme } from "../lib/theme";

const THEME_OPTIONS: ReadonlyArray<{
  value: Theme;
  label: string;
  ariaLabel: string;
  title: string;
  Icon: typeof Sun;
}> = [
  {
    value: "light",
    label: "Light",
    ariaLabel: "Light mode",
    title: "Switch to light mode",
    Icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    ariaLabel: "Dark mode",
    title: "Switch to dark mode",
    Icon: Moon,
  },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Color theme"
      className="inline-flex items-center rounded-full border border-[var(--border-pill)] bg-[var(--bg-surface)] p-[3px] shadow-sm transition-colors duration-200 motion-reduce:transition-none"
    >
      {THEME_OPTIONS.map(({ value, label, ariaLabel, title, Icon }) => {
        const isActive = theme === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => setTheme(value)}
            aria-label={ariaLabel}
            aria-pressed={isActive}
            title={title}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] font-medium tracking-wide transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)] motion-reduce:transition-none ${
              isActive
                ? "bg-[var(--toggle-active-bg)] text-[var(--toggle-active-text)] shadow-sm"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
