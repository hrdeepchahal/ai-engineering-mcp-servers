import { createApi } from '@reduxjs/toolkit/query/react';
import { toast } from 'sonner';

import { axiosBaseQuery } from './axiosBaseQuery';
import { API_URLS } from './apiUrls';
import {
  Create__Feature__Schema,
  Update__Feature__Schema,
  __Feature__ResponseSchema,
  __Feature__ListResponseSchema,
  type TCreate__Feature__Values,
  type TUpdate__Feature__Values,
  type T__Feature__Response,
  type T__Feature__ListResponse,
} from '@/types/__feature__.schema';
import { getErrorMessage } from '@/utils/getErrorMessage';

/**
 * __feature__Api — RTK Query slice for __Feature__.
 * Requests are validated with the shared Zod schema before sending; responses are
 * validated in transformResponse. Remove endpoints the feature doesn't need.
 */
export const __feature__Api = createApi({
  reducerPath: '__feature__Api',
  baseQuery: axiosBaseQuery(),
  tagTypes: ['__Feature__'],
  endpoints: (builder) => ({
    getAll__Feature__s: builder.query<T__Feature__ListResponse, void>({
      query: () => ({ url: API_URLS.__FEATURE__.GET_ALL, method: 'GET' }),
      transformResponse: (response: unknown): T__Feature__ListResponse =>
        __Feature__ListResponseSchema.parse(response),
      providesTags: ['__Feature__'],
    }),

    get__Feature__ById: builder.query<T__Feature__Response, string>({
      query: (id) => ({ url: `${API_URLS.__FEATURE__.GET_ALL}/${id}`, method: 'GET' }),
      transformResponse: (response: unknown): T__Feature__Response =>
        __Feature__ResponseSchema.parse(response),
      providesTags: ['__Feature__'],
    }),

    create__Feature__: builder.mutation<T__Feature__Response, TCreate__Feature__Values>({
      query: (data) => ({
        url: API_URLS.__FEATURE__.CREATE,
        method: 'POST',
        data: Create__Feature__Schema.parse(data),
      }),
      transformResponse: (response: unknown): T__Feature__Response =>
        __Feature__ResponseSchema.parse(response),
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          await queryFulfilled;
          toast.success('__Feature__ created successfully');
        } catch (err: unknown) {
          toast.error(getErrorMessage(err, 'Failed to create __Feature__'));
        }
      },
      invalidatesTags: ['__Feature__'],
    }),

    update__Feature__: builder.mutation<T__Feature__Response, { id: string; data: TUpdate__Feature__Values }>({
      query: ({ id, data }) => ({
        url: `${API_URLS.__FEATURE__.UPDATE}/${id}`,
        method: 'PATCH',
        data: Update__Feature__Schema.parse(data),
      }),
      transformResponse: (response: unknown): T__Feature__Response =>
        __Feature__ResponseSchema.parse(response),
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          await queryFulfilled;
          toast.success('__Feature__ updated successfully');
        } catch (err: unknown) {
          toast.error(getErrorMessage(err, 'Failed to update __Feature__'));
        }
      },
      invalidatesTags: ['__Feature__'],
    }),

    delete__Feature__: builder.mutation<void, string>({
      query: (id) => ({ url: `${API_URLS.__FEATURE__.DELETE}/${id}`, method: 'DELETE' }),
      async onQueryStarted(_arg, { queryFulfilled }) {
        try {
          await queryFulfilled;
          toast.success('__Feature__ deleted successfully');
        } catch (err: unknown) {
          toast.error(getErrorMessage(err, 'Failed to delete __Feature__'));
        }
      },
      invalidatesTags: ['__Feature__'],
    }),
  }),
});

export const {
  useGetAll__Feature__sQuery,
  useGet__Feature__ByIdQuery,
  useCreate__Feature__Mutation,
  useUpdate__Feature__Mutation,
  useDelete__Feature__Mutation,
} = __feature__Api;
