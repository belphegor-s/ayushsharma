'use client';
import { Moon, Sun } from 'lucide-react';
import { iconButtonClass } from '@/components/ui/frame';
import { play } from '@/lib/sound';
import { isDark, setTheme } from '@/lib/theme';

/* One press light/dark switch for the header. The footer's toggle also offers System.
   CSS picks the icon from the theme, so it is right before the script loads. */
export default function ThemeButton({ className = '' }) {
  const toggle = () => {
    const dark = isDark();
    play('themeSlide', dark ? 2 : 1, dark ? 1 : 2);
    setTheme(dark ? 'light' : 'dark');
  };

  return (
    <button type="button" data-sound="none" aria-label="Switch between light and dark theme" title="Switch theme" onClick={toggle} className={`${iconButtonClass} ${className}`}>
      <Sun size={15} strokeWidth={1.75} aria-hidden className="theme-icon col-start-1 row-start-1 dark:-rotate-90 dark:scale-0 dark:opacity-0" />
      <Moon size={15} strokeWidth={1.75} aria-hidden className="theme-icon col-start-1 row-start-1 rotate-90 scale-0 opacity-0 dark:rotate-0 dark:scale-100 dark:opacity-100" />
    </button>
  );
}
