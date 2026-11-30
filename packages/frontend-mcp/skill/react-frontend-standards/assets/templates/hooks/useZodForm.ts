import { useFormik, type FormikConfig, type FormikValues } from 'formik';
import { toFormikValidationSchema } from 'zod-formik-adapter';
import type { z } from 'zod';

export type TZodFormConfig<TValues extends FormikValues> = Omit<FormikConfig<TValues>, 'validationSchema'>;

/**
 * useZodForm — useFormik with the validation schema derived from a Zod schema.
 * Value types are inferred from the schema; no manual form types.
 */
export function useZodForm<TSchema extends z.ZodObject<z.ZodRawShape>>(
  schema: TSchema,
  config: TZodFormConfig<z.infer<TSchema>>,
) {
  return useFormik<z.infer<TSchema>>({
    ...config,
    validationSchema: toFormikValidationSchema(schema),
  });
}
