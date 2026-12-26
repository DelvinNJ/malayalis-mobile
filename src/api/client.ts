import axios from 'axios';
import { ENV_CONFIG } from '../config/env';

export const API_BASE_URL = ENV_CONFIG.apiBaseUrl;

export const REVERB_CONFIG = ENV_CONFIG.reverb;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler: (() => void) | null = null;

export function setApiAuthToken(token: string | null): void {
  if (token) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common.Authorization;
  }
}

export function registerUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url: string = error?.config?.url ?? '';
    const hasAuthHeader = Boolean(
      error?.config?.headers?.Authorization ||
        apiClient.defaults.headers.common.Authorization
    );

    if (
      status === 401 &&
      hasAuthHeader &&
      !url.includes('/auth/firebase') &&
      !url.includes('/auth/google') &&
      unauthorizedHandler
    ) {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);
