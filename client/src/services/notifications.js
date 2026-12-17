const VISIBLE_MS = 3500;

let current = null;
let timer;
const listeners = new Set();

function set(next) {
  current = next;
  for (const listener of listeners) listener();
}

export function notify(message) {
  clearTimeout(timer);
  set({ message });
  timer = setTimeout(() => set(null), VISIBLE_MS);
}

export const getNotification = () => current;

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
