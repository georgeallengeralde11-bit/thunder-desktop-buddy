// Counting and tidying text.
(() => {
  const T = (globalThis.Thunder ??= {});
  T.countText = (text) => {
    const words = (text.match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu) ?? []).length;
    return { words, characters: [...text].length, withoutSpaces: [...text.replace(/\s/g, '')].length, lines: text ? text.split('\n').length : 0, minutes: Math.max(words ? 1 : 0, Math.round(words / 220)) };
  };
  T.TEXT_TOOLS = {
    upper: ['UPPERCASE', (s) => s.toUpperCase()],
    lower: ['lowercase', (s) => s.toLowerCase()],
    title: ['Title Case', (s) => s.toLowerCase().replace(/(^|[\s([{"“‘-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())],
    sentence: ['Sentence case', (s) => s.toLowerCase().replace(/(^|[.!?]\s+|\n\s*)(\p{L})/gu, (_, a, b) => a + b.toUpperCase())],
    tidy: ['Tidy spaces', (s) => s.replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim()],
    join: ['Join lines', (s) => s.replace(/\s*\n\s*/g, ' ').trim()],
  };
})();
