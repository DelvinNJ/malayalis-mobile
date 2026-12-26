import React, { useState } from 'react';
import axios from 'axios';
import {
  ActivityIndicator,
  Alert,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  getAuth,
  getIdToken,
  GoogleAuthProvider,
  signInWithCredential,
} from '@react-native-firebase/auth';
import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import {
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react-native';
import {
  configureGoogleSignIn,
  isGoogleAuthConfigured,
} from '../config/googleAuth';
import { APP_INFO, APP_VERSION_LABEL } from '../config/appInfo';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, spacing } from '../theme/theme';

export function AuthScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const completeGoogleSignIn = useAppStore((s) => s.completeGoogleSignIn);

  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const configured = isGoogleAuthConfigured();

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);

    if (!configured) {
      Alert.alert(
        'Google Client ID Needed',
        'Paste your Google Web Client ID into src/config/googleAuth.ts (matching GOOGLE_CLIENT_ID in Laravel .env) and rebuild the app.'
      );
      return;
    }

    setSigningIn(true);
    try {
      configureGoogleSignIn();
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });

      const response = await GoogleSignin.signIn();

      if (isCancelledResponse(response)) {
        setSigningIn(false);
        return;
      }

      if (!isSuccessResponse(response)) {
        setErrorMsg('Google Sign-In did not complete. Please try again.');
        setSigningIn(false);
        return;
      }

      const googleIdToken = response.data.idToken;
      if (!googleIdToken) {
        setErrorMsg(
          'Google did not return an ID token. Verify that GOOGLE_WEB_CLIENT_ID is a "Web application" OAuth Client ID from your Firebase project.'
        );
        setSigningIn(false);
        return;
      }

      const googleCredential = GoogleAuthProvider.credential(googleIdToken);
      const userCredential = await signInWithCredential(
        getAuth(),
        googleCredential
      );
      const firebaseIdToken = await getIdToken(userCredential.user, true);

      await completeGoogleSignIn(firebaseIdToken);
      navigation.goBack();
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        const serverMessage =
          error.response?.data?.message ||
          error.response?.data?.errors?.id_token?.[0] ||
          (error.response?.status
            ? `Server rejected sign-in (HTTP ${error.response.status}).`
            : 'Could not reach the iUMAMi server. Check your internet connection and try again.');
        setErrorMsg(serverMessage);
      } else if (
        typeof error?.code === 'string' &&
        error.code.startsWith('auth/')
      ) {
        setErrorMsg(
          error.message ||
            'Firebase Authentication failed. Verify Google Sign-In is enabled in Firebase Console.'
        );
      } else if (isErrorWithCode(error)) {
        if (error.code === statusCodes.SIGN_IN_CANCELLED) {
          setSigningIn(false);
          return;
        }
        if (error.code === statusCodes.IN_PROGRESS) {
          setErrorMsg('Sign-in is already in progress.');
        } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          setErrorMsg(
            'Google Play Services is not available or outdated on this device.'
          );
        } else if (
          error.code === '10' ||
          String(error.message || '').includes('DEVELOPER_ERROR')
        ) {
          setErrorMsg(
            'Google Sign-In configuration error (Code 10). Check that your Android OAuth Client ID has package com.iumamiapp and your SHA-1 fingerprint.'
          );
        } else {
          setErrorMsg(error.message || 'Google Sign-In failed.');
        }
      } else {
        setErrorMsg(
          error?.message ||
            'Sign-in failed unexpectedly. Please try again.'
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + spacing.md }]}>
      <StatusBar barStyle="light-content" />

      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={styles.backBtn}
      >
        <ArrowLeft size={20} color={colors.white} />
      </TouchableOpacity>

      <View style={styles.hero}>
        <View style={styles.logoCircle}>
          <ShoppingBag size={36} color={colors.secondary} />
        </View>
        <Text style={styles.logoText}>iUMAMi</Text>
        <Text style={styles.tagline}>AUTHENTIC KERALA FLAVORS • MALTA</Text>
        <Text style={styles.desc}>
          Order authentic food, fresh spices, and daily groceries from trusted
          stores across Malta with live order tracking.
        </Text>
      </View>

      <View
        style={[
          styles.sheet,
          { paddingBottom: Math.max(insets.bottom, spacing.xl) },
        ]}
      >
        <Text style={styles.sheetTitle}>Sign in to continue</Text>
        <Text style={styles.sheetSub}>
          Fast, passwordless sign-in with your Google account
        </Text>

        {!configured && (
          <View style={styles.warningBox}>
            <AlertCircle size={16} color={colors.warning} />
            <Text style={styles.warningText}>
              Setup required: add your Google Web Client ID in{' '}
              <Text style={styles.mono}>src/config/googleAuth.ts</Text> and{' '}
              <Text style={styles.mono}>.env</Text>.
            </Text>
          </View>
        )}

        {errorMsg && (
          <View style={styles.errorBox}>
            <AlertCircle size={16} color={colors.danger} />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        <TouchableOpacity
          activeOpacity={0.88}
          disabled={signingIn}
          onPress={handleGoogleSignIn}
          style={[styles.googleBtn, signingIn && styles.googleBtnDisabled]}
        >
          {signingIn ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Text style={styles.googleMark}>G</Text>
          )}
          <Text style={styles.googleText}>
            {signingIn ? 'Signing in with Google...' : 'Continue with Google'}
          </Text>
        </TouchableOpacity>

        <View style={styles.securityNote}>
          <ShieldCheck size={15} color={colors.primary} />
          <Text style={styles.securityText}>
            Customer accounts only. Secured with Laravel Sanctum tokens.
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.guestBtn}
        >
          <Text style={styles.guestBtnText}>Browse as Guest</Text>
        </TouchableOpacity>

        <Text style={styles.versionTag}>
          {APP_INFO.name} {APP_VERSION_LABEL}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  backBtn: {
    marginLeft: spacing.lg,
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  logoCircle: {
    width: 78,
    height: 78,
    borderRadius: radius.xxl,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  logoText: {
    fontSize: 38,
    fontWeight: '900',
    color: colors.accent,
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(254,243,3,0.8)',
    letterSpacing: 2.2,
    marginTop: 4,
  },
  desc: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
    lineHeight: 22,
    marginTop: spacing.lg,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.heading,
    textAlign: 'center',
  },
  sheetSub: {
    fontSize: 13,
    color: colors.body,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.warningSoft,
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: colors.heading,
    lineHeight: 17,
  },
  mono: {
    fontWeight: '800',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
    lineHeight: 17,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  googleBtnDisabled: {
    opacity: 0.7,
  },
  googleMark: {
    fontSize: 18,
    fontWeight: '900',
    color: '#EA4335',
  },
  googleText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.heading,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  securityText: {
    fontSize: 11,
    color: colors.body,
  },
  guestBtn: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  guestBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  versionTag: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.muted,
    textAlign: 'center',
  },
});
