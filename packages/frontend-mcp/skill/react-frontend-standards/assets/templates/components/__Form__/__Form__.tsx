import { useState } from 'react';
import { useFormik } from 'formik';
import { toFormikValidationSchema } from 'zod-formik-adapter';
import { Loader2 } from 'lucide-react';

import Button from '@/components/Button';
import { useCreate__Feature__Mutation } from '@/services/__feature__Api';
import { Create__Feature__Schema, type TCreate__Feature__Values } from '@/types/__feature__.schema';
import { getErrorMessage } from '@/utils/getErrorMessage';
import { cn } from '@/utils/cn';

export interface I__Form__Props {
  /** Fired after a successful submit. */
  onSuccess?: () => void;
}

const INITIAL_VALUES: TCreate__Feature__Values = {
  name: '',
  email: '',
};

/**
 * __Form__ — Formik + Zod form. Validation comes ONLY from the shared schema;
 * the same schema validates the request inside the RTK mutation.
 */
export default function __Form__({ onSuccess }: I__Form__Props) {
  const [formError, setFormError] = useState<string | null>(null);
  const [create__Feature__, { isLoading }] = useCreate__Feature__Mutation();

  const formik = useFormik<TCreate__Feature__Values>({
    initialValues: INITIAL_VALUES,
    validationSchema: toFormikValidationSchema(Create__Feature__Schema),
    onSubmit: async (values, { resetForm }) => {
      setFormError(null);
      try {
        await create__Feature__(values).unwrap();
        resetForm();
        onSuccess?.();
      } catch (err: unknown) {
        setFormError(getErrorMessage(err, 'Something went wrong. Please try again.'));
      }
    },
  });

  const fieldError = (field: keyof TCreate__Feature__Values): string | undefined =>
    formik.touched[field] && formik.errors[field] ? String(formik.errors[field]) : undefined;

  const isSubmitting = isLoading || formik.isSubmitting;

  return (
    <form onSubmit={formik.handleSubmit} noValidate className="flex w-full max-w-md flex-col gap-4">
      {formError && (
        <div role="alert" className="rounded-md border border-error/30 bg-error/10 p-3 text-sm text-error">
          {formError}
        </div>
      )}

      {/* Repeat one block per schema field */}
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium text-foreground">
          Email
        </label>
        <input
          id="email"
          type="email"
          {...formik.getFieldProps('email')}
          aria-invalid={Boolean(fieldError('email'))}
          aria-describedby={fieldError('email') ? 'email-error' : undefined}
          className={cn(
            'rounded-md border border-border px-3 py-2 transition-colors duration-200 ease-in-out focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20',
            fieldError('email') && 'border-error',
          )}
        />
        {fieldError('email') && (
          <span id="email-error" role="alert" className="text-xs text-error">
            {fieldError('email')}
          </span>
        )}
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {isSubmitting ? 'Saving…' : 'Save'}
      </Button>
    </form>
  );
}
