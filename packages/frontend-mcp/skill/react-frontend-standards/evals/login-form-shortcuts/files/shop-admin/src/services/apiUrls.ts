/**
 * API URL registry — the ONLY place endpoint paths may be defined.
 */
export const API_URLS = {
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    PROFILE: '/auth/profile',
  },
} as const;
