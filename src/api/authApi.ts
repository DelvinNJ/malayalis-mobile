import { Platform } from 'react-native';
import { apiClient } from './client';
import { GoogleAuthResponse, MeResponse } from '../types/models';

export async function loginWithGoogleIdToken(
  firebaseIdToken: string,
  deviceName?: string
): Promise<GoogleAuthResponse['data']> {
  const { data } = await apiClient.post<GoogleAuthResponse>('/auth/firebase', {
    id_token: firebaseIdToken,
    device_name:
      deviceName || (Platform.OS === 'ios' ? 'iOS App' : 'Android App'),
  });
  return data.data;
}

export async function fetchCurrentUser(): Promise<MeResponse['data']> {
  const { data } = await apiClient.get<MeResponse>('/me');
  return data.data;
}

export async function logoutFromApi(
  allDevices = false,
  fcmToken?: string | null
): Promise<void> {
  await apiClient.post('/auth/logout', {
    all_devices: allDevices,
    ...(fcmToken ? { fcm_token: fcmToken } : {}),
  });
}
