import * as Keychain from 'react-native-keychain';

const AUTH_KEYCHAIN_SERVICE = 'com.iumamiapp.sanctum';

export async function saveAuthToken(token: string): Promise<void> {
  try {
    await Keychain.setGenericPassword('sanctum_token', token, {
      service: AUTH_KEYCHAIN_SERVICE,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  } catch {
    // Native Keychain unavailable until APK rebuild; session stays active in memory.
  }
}

export async function loadAuthToken(): Promise<string | null> {
  try {
    const credentials = await Keychain.getGenericPassword({
      service: AUTH_KEYCHAIN_SERVICE,
    });
    if (credentials && credentials.password) {
      return credentials.password;
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearAuthToken(): Promise<void> {
  try {
    await Keychain.resetGenericPassword({
      service: AUTH_KEYCHAIN_SERVICE,
    });
  } catch {
    // Ignore when Keychain entry doesn't exist or native module isn't linked yet.
  }
}
