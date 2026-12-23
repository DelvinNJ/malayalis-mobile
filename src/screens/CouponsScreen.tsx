import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Check, Copy, Ticket } from 'lucide-react-native';
import { useAppStore } from '../stores/useAppStore';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';

export function CouponsScreen() {
  const navigation = useNavigation();
  const coupons = useAppStore((s) => s.coupons);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const handleCopy = (id: number) => {
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <ScreenLayout
      title="Offers & Coupons"
      subtitle="Apply these codes at checkout"
      onBack={() => navigation.goBack()}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        {coupons.map((coupon) => {
          const copied = copiedId === coupon.id;
          return (
            <View key={coupon.id} style={styles.card}>
              <View style={styles.leftStrip}>
                <Ticket size={22} color={colors.accent} />
                <Text style={styles.valueText}>
                  {coupon.discount_type === 'percentage'
                    ? `${coupon.discount_value}%`
                    : formatEuro(coupon.discount_value)}
                </Text>
                <Text style={styles.offLabel}>OFF</Text>
              </View>

              <View style={styles.body}>
                <Text style={styles.code}>{coupon.code}</Text>
                <Text style={styles.desc}>{coupon.description}</Text>
                <Text style={styles.meta}>
                  Min order {formatEuro(coupon.min_order_amount)} • Valid until{' '}
                  {coupon.valid_until}
                </Text>
                <TouchableOpacity
                  onPress={() => handleCopy(coupon.id)}
                  style={[styles.copyBtn, copied && styles.copyBtnDone]}
                >
                  {copied ? (
                    <Check size={13} color={colors.white} />
                  ) : (
                    <Copy size={13} color={colors.primary} />
                  )}
                  <Text
                    style={[styles.copyText, copied && styles.copyTextDone]}
                  >
                    {copied ? 'Code Copied' : 'Copy Code'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  leftStrip: {
    width: 86,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  valueText: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.white,
    marginTop: 6,
  },
  offLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.accent,
    letterSpacing: 1,
  },
  body: {
    flex: 1,
    padding: spacing.md,
  },
  code: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.heading,
    letterSpacing: 0.8,
  },
  desc: {
    fontSize: 12,
    color: colors.body,
    marginTop: 3,
    lineHeight: 17,
  },
  meta: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 6,
  },
  copyBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.sm,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  copyBtnDone: {
    backgroundColor: colors.success,
  },
  copyText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  copyTextDone: {
    color: colors.white,
  },
});
