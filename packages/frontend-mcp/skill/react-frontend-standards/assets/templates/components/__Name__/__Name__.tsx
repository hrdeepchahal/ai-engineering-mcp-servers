import { cn } from '@/utils/cn';

export interface I__Name__Props {
  /** Extra classes merged onto the root element. */
  className?: string;
}

/**
 * __Name__ — <one-line description of what this component renders>.
 * Presentational only: data comes in via props or an RTK Query hook, logic lives in hooks/utils.
 */
export default function __Name__({ className }: I__Name__Props) {
  return <div className={cn('rounded-lg bg-surface p-4', className)}>__Name__</div>;
}
