export const THEMES = ['light', 'dark', 'system'];
export const ACCENTS = ['blue', 'green', 'plum', 'graphite'];

const listeners = new Set();

function setting(key, attribute, choices) {
  let current = choices[0];
  try {
    const saved = localStorage.getItem(key);
    if (choices.includes(saved)) current = saved;
  } catch {
    // Private windows can block storage. The choice then lasts until the page is closed.
  }
  const apply = () => {
    document.documentElement.dataset[attribute] = current;
  };
  apply();
  return {
    get: () => current,
    save(next) {
      current = next;
      apply();
      for (const listener of listeners) listener();
      try {
        localStorage.setItem(key, next);
      } catch {
        // See above.
      }
    },
  };
}

const theme = setting('deccandesk-theme', 'theme', THEMES);
const accent = setting('deccandesk-accent', 'accent', ACCENTS);

export const getTheme = theme.get;
export const saveTheme = theme.save;
export const getAccent = accent.get;
export const saveAccent = accent.save;

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
