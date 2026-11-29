// @types/k6 describes the k6 modules but not `console`, and we do not want the browser "DOM" library
// (it would let `window` and `fetch` compile, and k6 has neither). So we declare just what k6 gives us.
declare const console: {
  log(...args: unknown[]): void;
  info(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
  debug(...args: unknown[]): void;
};
