/* Centralized logger — the only place allowed to touch the console. Silent in production. */
const isDev = import.meta.env.DEV;

export const logger = {
  info: (message: string, meta?: unknown): void => {
    if (isDev) console.info(`[info] ${message}`, meta ?? '');
  },
  warn: (message: string, meta?: unknown): void => {
    if (isDev) console.warn(`[warn] ${message}`, meta ?? '');
  },
  error: (message: string, meta?: unknown): void => {
    if (isDev) console.error(`[error] ${message}`, meta ?? '');
  },
};
