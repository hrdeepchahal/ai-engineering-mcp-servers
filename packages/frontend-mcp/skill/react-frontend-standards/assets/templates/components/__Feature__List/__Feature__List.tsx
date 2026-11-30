import { Inbox, RefreshCw } from 'lucide-react';

import Button from '@/components/Button';
import { useGetAll__Feature__sQuery } from '@/services/__feature__Api';
import { getErrorMessage } from '@/utils/getErrorMessage';

const SKELETON_ROWS = 5;

/**
 * __Feature__List — data-driven list implementing the full production-UI checklist:
 * skeleton → error (+Retry) → empty state → data.
 */
export default function __Feature__List() {
  const { data, isLoading, isFetching, isError, error, refetch } = useGetAll__Feature__sQuery();

  if (isLoading) {
    return (
      <ul className="flex flex-col gap-3" aria-busy="true" aria-label="Loading __feature__s">
        {Array.from({ length: SKELETON_ROWS }, (_, i) => (
          <li
            key={i}
            className="h-16 animate-pulse rounded-lg bg-surface"
            style={{ animationDelay: `${i * 100}ms` }}
          />
        ))}
      </ul>
    );
  }

  if (isError) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-lg border border-error/30 p-6 text-center">
        <p className="text-error">{getErrorMessage(error, 'We could not load __feature__s.')}</p>
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} aria-hidden />
          Retry
        </Button>
      </div>
    );
  }

  if (!data || data.data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg p-8 text-center text-muted">
        <Inbox className="h-8 w-8" aria-hidden />
        <p>No __feature__s yet.</p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {data.data.map((item) => (
        <li key={item.id} className="rounded-lg bg-surface p-4 transition-colors duration-200 ease-in-out hover:bg-surface/80">
          {item.name}
        </li>
      ))}
    </ul>
  );
}
