import React from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { colors, radius, spacing } from '../theme/theme';

interface ScreenLayoutProps {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  headerVariant?: 'light' | 'brand' | 'none';
  children: React.ReactNode;
}

export function ScreenLayout({
  title,
  subtitle,
  onBack,
  rightSlot,
  headerVariant = 'light',
  children,
}: ScreenLayoutProps) {
  const insets = useSafeAreaInsets();
  const isBrand = headerVariant === 'brand';

  return (
    <View style={styles.root}>
      <StatusBar
        barStyle={isBrand ? 'light-content' : 'dark-content'}
      />

      {headerVariant !== 'none' && (
        <View
          style={[
            styles.header,
            { paddingTop: insets.top + spacing.sm },
            isBrand ? styles.headerBrand : styles.headerLight,
          ]}
        >
          <View style={styles.headerLeft}>
            {onBack && (
              <TouchableOpacity
                onPress={onBack}
                activeOpacity={0.75}
                style={[
                  styles.backBtn,
                  isBrand ? styles.backBtnBrand : styles.backBtnLight,
                ]}
              >
                <ChevronLeft
                  size={20}
                  color={isBrand ? colors.white : colors.heading}
                />
              </TouchableOpacity>
            )}
            <View style={styles.titleWrap}>
              {title ? (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.title,
                    { color: isBrand ? colors.white : colors.heading },
                  ]}
                >
                  {title}
                </Text>
              ) : null}
              {subtitle ? (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.subtitle,
                    { color: isBrand ? 'rgba(255,255,255,0.78)' : colors.muted },
                  ]}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
          </View>
          {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
        </View>
      )}

      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  headerLight: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerBrand: {
    backgroundColor: colors.primary,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.md,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnLight: {
    backgroundColor: colors.surfaceAlt,
  },
  backBtnBrand: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  rightSlot: {
    marginLeft: spacing.sm,
  },
  body: {
    flex: 1,
  },
});
