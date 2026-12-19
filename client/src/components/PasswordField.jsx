import { useState } from 'react';
import { Field } from './ui.jsx';

export function PasswordField({ label = 'Password', ...props }) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <Field
      label={label}
      name="password"
      type={isVisible ? 'text' : 'password'}
      autoCapitalize="none"
      spellCheck={false}
      suffix={
        <button
          type="button"
          aria-label={`${isVisible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          onClick={() => setIsVisible(!isVisible)}
          className="absolute inset-y-0 right-0 px-3 text-small font-medium text-muted hover:text-ink"
        >
          {isVisible ? 'Hide' : 'Show'}
        </button>
      }
      {...props}
    />
  );
}
