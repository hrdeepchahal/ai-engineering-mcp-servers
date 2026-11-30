import { appConfig } from '@/config/appConfig';
import { logger } from '@/utils/logger';

export interface ISSELifecycle {
  updateCachedData: (updater: (draft: unknown) => void) => void;
  cacheEntryRemoved: Promise<void>;
}

/** Return true to stop the stream. */
export type TProcessDataFn = (data: unknown, updateCachedData: ISSELifecycle['updateCachedData']) => boolean;

const DATA_PREFIX = 'data: ';
const DONE_SIGNAL = '[DONE]';

/**
 * Streams Server-Sent Events with native fetch (axios buffers the whole body and
 * cannot stream). Aborts automatically when the RTK cache entry is removed.
 */
export async function handleSSE(
  endpoint: string,
  lifecycle: ISSELifecycle,
  processData: TProcessDataFn,
): Promise<void> {
  const controller = new AbortController();
  const fullUrl = `${appConfig.baseUrl}${endpoint}`;

  lifecycle.cacheEntryRemoved
    .then(() => controller.abort())
    .catch((err: unknown) => logger.warn('SSE cache-removal hook failed', err));

  try {
    const response = await fetch(fullUrl, {
      signal: controller.signal,
      headers: { Accept: 'text/event-stream' },
    });
    if (!response.body) throw new Error('No readable stream available in the response');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith(DATA_PREFIX)) continue;
        const payload = line.slice(DATA_PREFIX.length).trim();
        if (payload === DONE_SIGNAL) {
          controller.abort();
          return;
        }
        try {
          const data: unknown = JSON.parse(payload);
          if (processData(data, lifecycle.updateCachedData)) {
            controller.abort();
            return;
          }
        } catch (parseError: unknown) {
          // A single malformed event must not kill the stream — log and continue.
          logger.warn('Skipping malformed SSE payload', parseError);
        }
      }
    }
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return;
    throw err;
  }
}
