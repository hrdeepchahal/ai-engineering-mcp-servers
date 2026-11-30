/**
 * API URL registry — the ONLY place endpoint paths may be defined.
 * Paths are relative; the base URL comes from appConfig (VITE_API_URL).
 * Feature keys and endpoint keys use UPPER_SNAKE_CASE.
 */
export const API_URLS = {
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    PROFILE: '/auth/profile',
  },
  __FEATURE__: {
    GET_ALL: '/__feature__s',
    CREATE: '/__feature__s',
    UPDATE: '/__feature__s',
    DELETE: '/__feature__s',
    STREAM: '/__feature__s/stream',
  },
} as const;
