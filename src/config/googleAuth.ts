import { GoogleSignin } from '@react-native-google-signin/google-signin';

/**
 * Paste your Google Cloud "Web application" OAuth 2.0 Client ID here.
 * It MUST match `GOOGLE_CLIENT_ID` in `d:\iumami\malayalis\.env`.
 *
 * Example: '1234567890-abcdefg.apps.googleusercontent.com'
 */
export const GOOGLE_WEB_CLIENT_ID = '479512592570-9f9tqtd1tqbm2m7nqfodlcr4tblfhjjo.apps.googleusercontent.com';

let configured = false;

export function isGoogleAuthConfigured(): boolean {
  return (
    GOOGLE_WEB_CLIENT_ID.trim().length > 0 &&
    GOOGLE_WEB_CLIENT_ID.trim().endsWith('.apps.googleusercontent.com')
  );
}

export function configureGoogleSignIn(): void {
  if (configured || !isGoogleAuthConfigured()) {
    return;
  }

  GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID.trim(),
    offlineAccess: false,
  });

  configured = true;
}
