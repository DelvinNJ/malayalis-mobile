import React, { useEffect } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronRight, LogIn, Package } from 'lucide-react-native';
import { useAppStore } from '../stores/useAppStore';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { EmptyState } from '../components/EmptyState';
import { RootStackParamList } from '../navigation/types';
import { OrderStatus } from '../types/models';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const statusColors: Record<OrderStatus, { bg: string; fg: string }> = {
  pending: { bg: colors.warningSoft, fg: colors.warning },
  processing: { bg: colors.infoSoft, fg: colors.info },
  ready_for_pickup: { bg: '#F3E8FF', fg: '#7E22CE' },
  picked_up: { bg: colors.primarySoft, fg: colors.primary },
  delivered: { bg: colors.successSoft, fg: colors.success },
  cancelled: { bg: colors.dangerSoft, fg: colors.danger },
};

export function OrdersScreen() {
  const navigation = useNavigation<Nav>();
  const authToken = useAppStore((s) => s.authToken);
  const orders = useAppStore((s) => s.orders);
  const ordersLoading = useAppStore((s) => s.ordersLoading);
  const syncOrders = useAppStore((s) => s.syncOrders);

  useEffect(() => {
    if (authToken) {
      syncOrders();
    }
  }, [authToken, syncOrders]);

  if (!authToken) {
    return (
      <ScreenLayout
        title="My Orders"
        subtitle="Track live deliveries & past orders"
        onBack={() => navigation.goBack()}
      >
        <EmptyState
          icon={<LogIn size={30} color={colors.primary} />}
          title="Sign in to view your orders"
          subtitle="Sign in with your Google account to track active deliveries and review past meals."
          actionLabel="Continue with Google"
          onAction={() => navigation.navigate('Auth')}
        />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout
      title="My Orders"
      subtitle="Track live deliveries & past orders"
      onBack={() => navigation.goBack()}
    >
      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={ordersLoading}
            onRefresh={syncOrders}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        renderItem={({ item }) => {
          const badge = statusColors[item.status] ?? statusColors.pending;
          return (
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() =>
                navigation.navigate('OrderTracking', { orderId: item.id })
              }
              style={styles.card}
            >
              <View style={styles.topRow}>
                <View>
                  <Text style={styles.orderNum}>#{item.order_number}</Text>
                  <Text style={styles.date}>{item.created_at}</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.badgeText, { color: badge.fg }]}>
                    {item.status.replace(/_/g, ' ').toUpperCase()}
                  </Text>
                </View>
              </View>

              <Text style={styles.storeName}>{item.store_name}</Text>
              <Text style={styles.itemsPreview} numberOfLines={1}>
                {item.items
                  .map((i) => `${i.quantity}x ${i.product_name}`)
                  .join(', ')}
              </Text>

              <View style={styles.bottomRow}>
                <Text style={styles.total}>{formatEuro(item.total)}</Text>
                <View style={styles.linkRow}>
                  <Text style={styles.linkText}>
                    {item.status === 'delivered'
                      ? 'View & Review'
                      : 'Track Live'}
                  </Text>
                  <ChevronRight size={15} color={colors.primary} />
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon={<Package size={30} color={colors.primary} />}
            title="No orders yet"
            subtitle="Your live and past orders will appear here once you place an order."
            actionLabel="Browse Menu"
            onAction={() =>
              navigation.navigate('MainTabs', { screen: 'MenuTab' })
            }
          />
        }
      />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  list: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderNum: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.heading,
  },
  date: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  storeName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
    marginTop: spacing.sm,
  },
  itemsPreview: {
    fontSize: 12,
    color: colors.body,
    marginTop: 3,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceAlt,
  },
  total: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.heading,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
});
