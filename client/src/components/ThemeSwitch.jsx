import { useState } from 'react';
import { getTheme, saveTheme, THEMES } from '../services/theme.js';
import { Icon } from './Icon.jsx';

const LABELS = { system: 'Match device theme', light: 'Light theme', dark: 'Dark theme' };

export function ThemeSwitch() {
  const [theme, setTheme] = useState(getTheme);
  const choose = (next) => {
    saveTheme(next);
    setTheme(next);
  };
  return (
    <div role="group" aria-label="Theme" className="flex rounded-md bg-raised p-1">
      {THEMES.map((name) => (
        <button
          key={name}
          type="button"
          aria-label={LABELS[name]}
          title={LABELS[name]}
          aria-pressed={name === theme}
          onClick={() => choose(name)}
          className={`flex h-8 flex-1 items-center justify-center rounded-sm ${
            name === theme ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
          }`}
        >
          <Icon name={name} className="size-4" />
        </button>
      ))}
    </div>
  );
}
