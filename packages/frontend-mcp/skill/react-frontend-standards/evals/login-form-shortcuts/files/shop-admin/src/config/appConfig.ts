import { z } from 'zod';

/** Validates VITE_* env vars once at startup so misconfiguration fails fast. */
const EnvSchema = z.object({
  VITE_API_URL: z.string().min(1, 'VITE_API_URL is required').url('VITE_API_URL must be a valid URL'),
  MODE: z.string(),
});

const env = EnvSchema.parse(import.meta.env);

export const appConfig = {
  baseUrl: env.VITE_API_URL,
  env: env.MODE,
  isDev: import.meta.env.DEV,
} as const;
