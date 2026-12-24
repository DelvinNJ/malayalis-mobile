import axios from 'axios';
import { Platform } from 'react-native';

// Android Emulator / USB via `adb reverse tcp:8000 tcp:8000` uses 127.0.0.1
export const API_BASE_URL =
  Platform.OS === 'android'
    ? 'http://127.0.0.1:8000/api/v1'
    : 'http://127.0.0.1:8000/api/v1';

export const REVERB_CONFIG = {
  host: '127.0.0.1',
  port: 9000,
  scheme: 'http',
};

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
      !url.includes('/auth/google') &&
      unauthorizedHandler
    ) {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);
