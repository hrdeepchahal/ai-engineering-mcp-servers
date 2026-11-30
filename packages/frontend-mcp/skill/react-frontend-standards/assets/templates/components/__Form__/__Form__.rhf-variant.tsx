// Use this variant ONLY when the project already uses react-hook-form.
// If shared/generated/zod-schemas.ts exists, import the schema from there instead of '@/types/...'.
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';

import Button from '@/components/Button';
import { useCreate__Feature__Mutation } from '@/services/__feature__Api';
import { Create__Feature__Schema, type TCreate__Feature__Values } from '@/types/__feature__.schema';
import { getErrorMessage } from '@/utils/getErrorMessage';

export interface I__Form__Props {
  onSuccess?: () => void;
}

export default function __Form__({ onSuccess }: I__Form__Props) {
  const [formError, setFormError] = useState<string | null>(null);
  const [create__Feature__] = useCreate__Feature__Mutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TCreate__Feature__Values>({ resolver: zodResolver(Create__Feature__Schema) });

  const onSubmit = async (values: TCreate__Feature__Values): Promise<void> => {
    setFormError(null);
    try {
      await create__Feature__(values).unwrap();
      reset();
      onSuccess?.();
    } catch (err: unknown) {
      setFormError(getErrorMessage(err, 'Something went wrong. Please try again.'));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex w-full max-w-md flex-col gap-4">
      {formError && <div role="alert" className="rounded-md bg-error/10 p-3 text-sm text-error">{formError}</div>}
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium">Email</label>
        <input id="email" type="email" {...register('email')} aria-invalid={Boolean(errors.email)} className="rounded-md border px-3 py-2" />
        {errors.email && <span role="alert" className="text-xs text-error">{errors.email.message}</span>}
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {isSubmitting ? 'Saving…' : 'Save'}
      </Button>
    </form>
  );
}
