import React from 'react';
import {
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, ShieldCheck, ShoppingBag } from 'lucide-react-native';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, spacing } from '../theme/theme';

export function AuthScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const signInDemoUser = useAppStore((s) => s.signInDemoUser);

  const handleSignIn = (provider: 'google' | 'apple') => {
    signInDemoUser(provider);
    navigation.goBack();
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
          Order authentic food, fresh spices, and daily groceries from trusted stores across Malta with live order tracking.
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

        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => handleSignIn('google')}
          style={styles.googleBtn}
        >
          <Text style={styles.googleMark}>G</Text>
          <Text style={styles.googleText}>Continue with Google</Text>
        </TouchableOpacity>

        {Platform.OS === 'ios' ? (
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => handleSignIn('apple')}
            style={styles.appleBtn}
          >
            <Text style={styles.appleText}>Continue with Apple</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => handleSignIn('apple')}
            style={styles.appleBtn}
          >
            <Text style={styles.appleText}>Continue with Apple (iOS Ready)</Text>
          </TouchableOpacity>
        )}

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
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    height: 50,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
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
  appleBtn: {
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appleText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.white,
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
});
