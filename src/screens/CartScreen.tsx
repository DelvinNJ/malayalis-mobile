import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBasket,
  Store as StoreIcon,
  Trash2,
  Truck,
} from 'lucide-react-native';
import { getItemUnitPrice, useAppStore } from '../stores/useAppStore';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { EmptyState } from '../components/EmptyState';
import { AnimatedPressScale } from '../components/AnimatedPressScale';
import { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function CartScreen() {
  const navigation = useNavigation<Nav>();
  const cartItems = useAppStore((s) => s.cartItems);
  const cartStore = useAppStore((s) => s.cartStore);
  const cartSummary = useAppStore((s) => s.cartSummary);
  const cartLoading = useAppStore((s) => s.cartLoading);
  const syncCart = useAppStore((s) => s.syncCart);
  const updateCartQuantity = useAppStore((s) => s.updateCartQuantity);
  const removeCartItem = useAppStore((s) => s.removeCartItem);
  const clearCart = useAppStore((s) => s.clearCart);
  const user = useAppStore((s) => s.user);
  const authToken = useAppStore((s) => s.authToken);

  useEffect(() => {
    if (authToken) {
      syncCart();
    }
  }, [authToken, syncCart]);

  const store = useMemo(() => {
    if (cartItems.length === 0) return null;
    return cartStore ?? cartItems[0].product.store ?? null;
  }, [cartItems, cartStore]);

  const localSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + getItemUnitPrice(item) * item.quantity,
        0
      ),
    [cartItems]
  );

  const subtotal =
    authToken && cartSummary ? cartSummary.subtotal : localSubtotal;
  const freeThreshold =
    authToken && cartSummary
      ? cartSummary.free_delivery_threshold
      : (store?.min_order_value ?? 0);
  const remainingForFree =
    authToken && cartSummary
      ? cartSummary.remaining_for_free_delivery
      : freeThreshold > 0
        ? Math.max(0, freeThreshold - subtotal)
        : 0;
  const progressPct =
    freeThreshold > 0
      ? Math.min(100, (subtotal / Math.max(1, freeThreshold)) * 100)
      : 100;
  const shipping =
    authToken && cartSummary
      ? cartSummary.estimated_shipping
      : cartItems.length === 0
        ? 0
        : freeThreshold > 0 && remainingForFree === 0
          ? 0
          : (store?.shipping_charge ?? 0);
  const total =
    authToken && cartSummary ? cartSummary.estimated_total : subtotal + shipping;

  const storeName = store?.name || cartItems[0]?.product.store_name || '';
  const storeAddress = [store?.address, store?.city].filter(Boolean).join(', ');

  // Smooth animated free-delivery progress bar
  const progressAnim = useRef(new Animated.Value(progressPct)).current;
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progressPct,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progressPct, progressAnim]);

  // Subtle spring highlight on the total price when items/quantities change
  const totalScale = useRef(new Animated.Value(1)).current;
  const prevTotalRef = useRef(total);
  useEffect(() => {
    if (prevTotalRef.current !== total && cartItems.length > 0) {
      totalScale.stopAnimation();
      Animated.sequence([
        Animated.spring(totalScale, {
          toValue: 1.08,
          friction: 5,
          tension: 240,
          useNativeDriver: true,
        }),
        Animated.spring(totalScale, {
          toValue: 1,
          friction: 6,
          tension: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
    prevTotalRef.current = total;
  }, [total, cartItems.length, totalScale]);

  return (
    <ScreenLayout
      title="Your Basket"
      subtitle={storeName ? `Ordering from ${storeName}` : 'Single-store basket'}
      rightSlot={
        cartItems.length > 0 ? (
          <TouchableOpacity onPress={() => clearCart()} style={styles.clearBtn}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        ) : null
      }
    >
      {cartItems.length === 0 ? (
        <EmptyState
          icon={<ShoppingBasket size={32} color={colors.primary} />}
          title="Your basket is empty"
          subtitle="Explore authentic Asian meals and fresh Malta groceries to start an order."
          actionLabel="Explore Menu"
          onAction={() =>
            navigation.navigate('MainTabs', { screen: 'MenuTab' })
          }
        />
      ) : (
        <View style={styles.flex}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={cartLoading}
                onRefresh={syncCart}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          >
            {/* Store Header Banner */}
            {Boolean(storeName) && (
              <View style={styles.storeBanner}>
                <View style={styles.storeIconWrap}>
                  <StoreIcon size={18} color={colors.primary} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.storeName}>{storeName}</Text>
                  {Boolean(storeAddress) && (
                    <Text style={styles.storeAddr}>{storeAddress}</Text>
                  )}
                </View>
              </View>
            )}

            {/* Free Shipping Progress */}
            {freeThreshold > 0 && (
              <View style={styles.shippingCard}>
                <View style={styles.shippingRow}>
                  <Truck size={15} color={colors.primary} />
                  <Text style={styles.shippingText}>
                    {remainingForFree === 0
                      ? 'You unlocked FREE delivery!'
                      : `Add ${formatEuro(remainingForFree)} more for FREE delivery`}
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <Animated.View
                    style={[
                      styles.progressFill,
                      {
                        width: progressAnim.interpolate({
                          inputRange: [0, 100],
                          outputRange: ['0%', '100%'],
                          extrapolate: 'clamp',
                        }),
                      },
                    ]}
                  />
                </View>
              </View>
            )}

            {/* Cart Items */}
            <View style={styles.itemsCard}>
              {cartItems.map((item, idx) => {
                const unitPrice = getItemUnitPrice(item);
                const isLast = idx === cartItems.length - 1;
                return (
                  <View
                    key={item.id}
                    style={[styles.itemRow, !isLast && styles.itemDivider]}
                  >
                    <Image
                      source={{ uri: item.product.image_url }}
                      style={styles.itemImage}
                    />
                    <View style={styles.itemBody}>
                      <View style={styles.itemTop}>
                        <Text style={styles.itemName} numberOfLines={2}>
                          {item.product.name}
                        </Text>
                        <TouchableOpacity
                          onPress={() => removeCartItem(item.id)}
                          hitSlop={8}
                        >
                          <Trash2 size={16} color={colors.muted} />
                        </TouchableOpacity>
                      </View>
                      {item.variant && (
                        <Text style={styles.itemVariant}>
                          {item.variant.name}
                        </Text>
                      )}
                      <View style={styles.itemBottom}>
                        <Text style={styles.itemPrice}>
                          {formatEuro(unitPrice * item.quantity)}
                        </Text>
                        <View style={styles.stepper}>
                          <TouchableOpacity
                            onPress={() =>
                              updateCartQuantity(item.id, item.quantity - 1)
                            }
                            style={styles.stepBtn}
                          >
                            <Minus size={14} color={colors.heading} />
                          </TouchableOpacity>
                          <Text style={styles.stepQty}>{item.quantity}</Text>
                          <TouchableOpacity
                            onPress={() =>
                              updateCartQuantity(item.id, item.quantity + 1)
                            }
                            style={styles.stepBtn}
                          >
                            <Plus size={14} color={colors.heading} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Summary */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Order Summary</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal</Text>
                <Text style={styles.summaryVal}>{formatEuro(subtotal)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Estimated Delivery</Text>
                <Text
                  style={[
                    styles.summaryVal,
                    shipping === 0 && { color: colors.success },
                  ]}
                >
                  {shipping === 0 ? 'FREE' : formatEuro(shipping)}
                </Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryRow}>
                <Text style={styles.totalLabel}>Total (COD)</Text>
                <Animated.Text
                  style={[
                    styles.totalVal,
                    { transform: [{ scale: totalScale }] },
                  ]}
                >
                  {formatEuro(total)}
                </Animated.Text>
              </View>
            </View>
          </ScrollView>

          {/* Checkout CTA */}
          <View style={styles.footer}>
            <AnimatedPressScale
              onPress={() =>
                user
                  ? navigation.navigate('Checkout')
                  : navigation.navigate('Auth')
              }
              scaleTo={0.97}
            >
              <View style={styles.checkoutBtn}>
                <Text style={styles.checkoutText}>
                  {user
                    ? `Proceed to Checkout • ${formatEuro(total)}`
                    : 'Sign In with Google to Checkout'}
                </Text>
                <ArrowRight size={18} color={colors.white} />
              </View>
            </AnimatedPressScale>
          </View>
        </View>
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.dangerSoft,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: 100,
  },
  storeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  storeIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.heading,
  },
  storeAddr: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  shippingCard: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  shippingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  shippingText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  progressTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: 'rgba(19,110,67,0.16)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  itemsCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  itemRow: {
    flexDirection: 'row',
    padding: spacing.md,
    gap: spacing.md,
  },
  itemDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceAlt,
  },
  itemImage: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
  },
  itemBody: {
    flex: 1,
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.heading,
    flex: 1,
  },
  itemVariant: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  itemBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  itemPrice: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.primary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 2,
  },
  stepBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepQty: {
    width: 24,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '800',
    color: colors.heading,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.heading,
    marginBottom: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 13,
    color: colors.body,
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.heading,
  },
  totalVal: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.primary,
  },
  footer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.lg,
  },
  checkoutBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  checkoutText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.white,
  },
});
