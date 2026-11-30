import { z } from 'zod';

/**
 * __Feature__ schemas — SINGLE SOURCE OF TRUTH.
 * Imported by form components (client validation) AND the RTK API slice
 * (request + response validation). Never duplicate these rules elsewhere.
 * Every rule carries a user-facing message. Written in syntax valid for Zod v3 AND v4
 * (string message argument); check the installed major before using v-specific params.
 */
export const Create__Feature__Schema = z.object({
  // Example fields — replace with the real contract (mirror the backend DTO exactly if available):
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must not exceed 100 characters'),
  email: z.string().min(1, 'Email is required').email('Please enter a valid email address'),
});
export type TCreate__Feature__Values = z.infer<typeof Create__Feature__Schema>;

export const Update__Feature__Schema = Create__Feature__Schema.partial();
export type TUpdate__Feature__Values = z.infer<typeof Update__Feature__Schema>;

export const __Feature__ResponseSchema = Create__Feature__Schema.extend({
  id: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type T__Feature__Response = z.infer<typeof __Feature__ResponseSchema>;

export const __Feature__ListResponseSchema = z.object({
  data: z.array(__Feature__ResponseSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
});
export type T__Feature__ListResponse = z.infer<typeof __Feature__ListResponseSchema>;
