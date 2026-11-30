import { createApi } from '@reduxjs/toolkit/query/react';

import { axiosBaseQuery } from './axiosBaseQuery';
import { API_URLS } from './apiUrls';

export interface IProfile {
  id: string;
  email: string;
}

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: axiosBaseQuery(),
  endpoints: (builder) => ({
    getProfile: builder.query<IProfile, void>({
      query: () => ({ url: API_URLS.AUTH.PROFILE, method: 'GET' }),
    }),
  }),
});

export const { useGetProfileQuery } = authApi;
