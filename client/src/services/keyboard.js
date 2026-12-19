const isTyping = ({ tagName, isContentEditable }) =>
  isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName);

export const isSearchShortcut = (event) =>
  event.key === '/' &&
  !event.defaultPrevented &&
  !(event.ctrlKey || event.metaKey || event.altKey) &&
  !isTyping(event.target) &&
  !document.querySelector('dialog[open]');
