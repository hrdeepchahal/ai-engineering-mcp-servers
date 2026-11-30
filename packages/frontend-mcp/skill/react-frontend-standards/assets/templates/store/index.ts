import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';

import { __feature__Api } from '@/services/__feature__Api';

/**
 * Root store. Every RTK Query slice must be registered here (reducer + middleware).
 * When adding a slice to an EXISTING store, only add its two lines — don't rewrite the file.
 */
export const store = configureStore({
  reducer: {
    [__feature__Api.reducerPath]: __feature__Api.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(__feature__Api.middleware),
});

setupListeners(store.dispatch);

export type TRootState = ReturnType<typeof store.getState>;
export type TAppDispatch = typeof store.dispatch;
