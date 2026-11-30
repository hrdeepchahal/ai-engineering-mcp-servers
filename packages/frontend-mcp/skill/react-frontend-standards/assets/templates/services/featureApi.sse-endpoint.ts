// Snippet: add inside `endpoints: (builder) => ({ ... })` of a feature API slice
// ONLY when the backend exposes an SSE stream. Also add:
//   import { handleSSE } from './sseHandler';
// and export `useStream__Feature__Query`.
    stream__Feature__: builder.query<T__Feature__Response[], void>({
      queryFn: () => ({ data: [] }),
      keepUnusedDataFor: 0,
      async onCacheEntryAdded(_arg, { updateCachedData, cacheDataLoaded, cacheEntryRemoved }) {
        await cacheDataLoaded;
        await handleSSE(
          API_URLS.__FEATURE__.STREAM,
          {
            updateCachedData: (updater) => updateCachedData((draft) => updater(draft)),
            cacheEntryRemoved,
          },
          (data) => {
            const parsed = __Feature__ResponseSchema.safeParse(data);
            if (parsed.success) {
              updateCachedData((draft) => {
                draft.push(parsed.data);
              });
            }
            return false; // return true to stop the stream
          },
        );
      },
    }),
