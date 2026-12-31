import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { ACTIVE_ENV, type AppEnvironment } from './env';

/**
 * Google Cloud "Web application" OAuth 2.0 Client ID per environment.
 * Each MUST match `GOOGLE_CLIENT_ID` (or be listed in `GOOGLE_ALLOWED_CLIENT_IDS`)
 * in the corresponding backend `.env`.
 */
const GOOGLE_WEB_CLIENT_IDS: Record<AppEnvironment, string> = {
  local: '671698152246-l38tue8ijnnrrsa4ghiv6arrmv8sdao9.apps.googleusercontent.com',
  uat: '671698152246-l38tue8ijnnrrsa4ghiv6arrmv8sdao9.apps.googleusercontent.com',
  production: '639199212948-7qrftageo0996bdscbakr5tncc02obt7.apps.googleusercontent.com',
};

export const GOOGLE_WEB_CLIENT_ID = GOOGLE_WEB_CLIENT_IDS[ACTIVE_ENV];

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
