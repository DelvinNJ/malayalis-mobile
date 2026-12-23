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
