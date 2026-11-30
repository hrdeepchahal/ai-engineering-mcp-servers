import axios from 'axios';
import type { AxiosError, AxiosRequestConfig } from 'axios';
import type { BaseQueryFn } from '@reduxjs/toolkit/query';

import { appConfig } from '@/config/appConfig';
import { ROUTES } from '@/constants/routes.constants';

import { API_URLS } from './apiUrls';

/** Standard API success wrapper. */
export interface IApiResponse<T = unknown> {
  data: T;
  message?: string;
  statusCode?: number;
}

/** Server-side error payload. */
export interface IApiErrorData {
  message: string;
  error?: string;
  statusCode?: number;
  details?: Array<{ field: string; message: string }>;
}

/** Error shape every RTK Query endpoint receives on failure. */
export interface IApiError {
  status: number | undefined;
  data: IApiErrorData | string;
  /** Always a user-friendly message — safe to show in the UI. */
  userMessage: string;
}

/** Arguments accepted by axiosBaseQuery. */
export interface IBaseQueryArgs {
  url: string;
  method: AxiosRequestConfig['method'];
  data?: AxiosRequestConfig['data'];
  params?: AxiosRequestConfig['params'];
  headers?: AxiosRequestConfig['headers'];
}

/** localStorage key for the auth token — import this instead of repeating the string. */
export const TOKEN_STORAGE_KEY = 'token';
const HTTP_STATUS = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  SERVER_ERROR_MIN: 500,
} as const;

/**
 * Requests whose 401 means "wrong credentials", not "session expired".
 * They must NOT trigger the global logout redirect, or the page reloads and the
 * login form never gets to show its error.
 */
const CREDENTIAL_ENDPOINTS: readonly string[] = [API_URLS.AUTH.LOGIN];

const isCredentialRequest = (error: AxiosError): boolean =>
  CREDENTIAL_ENDPOINTS.includes(error.config?.url ?? '');

/** Maps technical errors to messages a user can act on. Never leaks raw server text for 5xx. */
const mapErrorToUserMessage = (error: AxiosError<IApiErrorData>): string => {
  const status = error.response?.status;
  if (status === HTTP_STATUS.UNAUTHORIZED && isCredentialRequest(error)) {
    return 'Invalid email or password.';
  }
  const serverMessage = error.response?.data?.message;

  if (!status) return 'Network failure. Please check your internet connection.';
  if (status >= HTTP_STATUS.SERVER_ERROR_MIN) return 'The server is temporarily unavailable. Please try again later.';

  switch (status) {
    case HTTP_STATUS.BAD_REQUEST:
      return serverMessage || 'Invalid request. Please check your input.';
    case HTTP_STATUS.UNAUTHORIZED:
      return 'Your session has expired. Please log in again.';
    case HTTP_STATUS.FORBIDDEN:
      return 'You do not have permission to perform this action.';
    case HTTP_STATUS.NOT_FOUND:
      return 'The requested resource was not found.';
    default:
      return serverMessage || 'An unexpected error occurred. Please try again.';
  }
};

const apiClient = axios.create({ baseURL: appConfig.baseUrl });

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<IApiErrorData>) => {
    if (error.response?.status === HTTP_STATUS.UNAUTHORIZED && !isCredentialRequest(error)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.location.href = ROUTES.LOGIN;
    }
    return Promise.reject(error);
  },
);

/**
 * RTK Query base query backed by axios. Every REST endpoint uses this so auth,
 * base URL and error mapping live in exactly one place.
 */
export const axiosBaseQuery =
  (): BaseQueryFn<IBaseQueryArgs, unknown, IApiError> =>
  async ({ url, method, data, params, headers }) => {
    try {
      const result = await apiClient({ url, method, data, params, headers });
      return { data: result.data };
    } catch (axiosError) {
      const err = axiosError as AxiosError<IApiErrorData>;
      return {
        error: {
          status: err.response?.status,
          data: err.response?.data ?? err.message,
          userMessage: mapErrorToUserMessage(err),
        },
      };
    }
  };
