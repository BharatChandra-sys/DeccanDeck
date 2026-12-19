import { useEffect, useRef, useState } from 'react';
import { inputClass } from '../../components/ui.jsx';
import { isSearchShortcut } from '../../services/keyboard.js';

export function SearchBox({ label, value, onSearch, className = 'w-full sm:w-72', autoFocus }) {
  const [text, setText] = useState(value);
  const input = useRef(null);
  useEffect(() => {
    const focusSearch = (event) => {
      if (!isSearchShortcut(event)) return;
      event.preventDefault();
      input.current.focus();
    };
    document.addEventListener('keydown', focusSearch);
    return () => document.removeEventListener('keydown', focusSearch);
  }, []);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (text.trim() === value) return undefined;
    const timer = setTimeout(() => onSearch(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text, value, onSearch]);
  return (
    <div className={`relative ${className}`}>
      <input
        ref={input}
        type="search"
        aria-label={label}
        aria-keyshortcuts="/"
        placeholder={label}
        maxLength={120}
        autoFocus={autoFocus}
        className={`peer ${inputClass}`}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {!text && (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-sm border border-line px-1.5 text-caption text-muted peer-focus:hidden md:block"
        >
          /
        </kbd>
      )}
    </div>
  );
}
