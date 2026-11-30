import __Feature__List from '@/components/__Feature__List';

/**
 * __Page__ page — composes components; holds no data-fetching or business logic itself.
 * Register in the router with React.lazy(() => import('@/pages/__Page__')).
 */
export default function __Page__Page() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8">
      <h1 className="text-2xl font-semibold text-foreground">__Page__</h1>
      <__Feature__List />
    </main>
  );
}
