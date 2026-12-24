import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Banknote,
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  Store as StoreIcon,
  Tag,
} from 'lucide-react-native';
import { previewCheckoutApi, validateCouponApi } from '../api/checkoutApi';
import { getItemUnitPrice, useAppStore } from '../stores/useAppStore';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { RootStackParamList } from '../navigation/types';
import { CheckoutPreviewData } from '../types/models';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const PICKUP_SLOTS = [
  { label: 'In 1 hr 15 min', minutesAhead: 75 },
  { label: 'In 1 hr 30 min', minutesAhead: 90 },
  { label: 'In 2 hours', minutesAhead: 120 },
  { label: 'In 3 hours', minutesAhead: 180 },
];

export function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();

  const authToken = useAppStore((s) => s.authToken);
  const cartItems = useAppStore((s) => s.cartItems);
  const cartStore = useAppStore((s) => s.cartStore);
  const addresses = useAppStore((s) => s.addresses);
  const syncAddresses = useAppStore((s) => s.syncAddresses);
  const submitOrder = useAppStore((s) => s.submitOrder);

  const [deliveryType, setDeliveryType] = useState<'delivery' | 'pickup'>(
    'delivery'
  );
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
    addresses.find((a) => a.is_primary)?.id ?? addresses[0]?.id ?? null
  );
  const [pickupMinutes, setPickupMinutes] = useState<number>(
    PICKUP_SLOTS[0].minutesAhead
  );
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(
    null
  );
  const [appliedCouponId, setAppliedCouponId] = useState<number | null>(null);
  const [couponMsg, setCouponMsg] = useState<{
    text: string;
    ok: boolean;
  } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [orderNotes, setOrderNotes] = useState('');

  const [preview, setPreview] = useState<CheckoutPreviewData | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    if (authToken) {
      syncAddresses();
    }
  }, [authToken, syncAddresses]);

  useEffect(() => {
    if (!selectedAddressId && addresses.length > 0) {
      setSelectedAddressId(
        addresses.find((a) => a.is_primary)?.id ?? addresses[0].id
      );
    }
  }, [addresses, selectedAddressId]);

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) ?? addresses[0] ?? null;

  const pickupTimeIso = useMemo(
    () => new Date(Date.now() + pickupMinutes * 60_000).toISOString(),
    [pickupMinutes]
  );

  const loadPreview = useCallback(async () => {
    if (!authToken || cartItems.length === 0) {
      setPreview(null);
      return;
    }

    setPreviewLoading(true);
    try {
      const data = await previewCheckoutApi({
        delivery_type: deliveryType,
        address_id: deliveryType === 'delivery' ? selectedAddress?.id ?? null : null,
        pickup_time: deliveryType === 'pickup' ? pickupTimeIso : null,
        coupon_code: appliedCouponCode,
        coupon_id: appliedCouponId,
      });
      setPreview(data);
    } catch {
      setPreview(null);
    } finally {
      setPreviewLoading(false);
    }
  }, [
    authToken,
    cartItems.length,
    deliveryType,
    selectedAddress?.id,
    pickupTimeIso,
    appliedCouponCode,
    appliedCouponId,
  ]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  const store = useMemo(() => {
    if (preview?.store) return preview.store;
    if (cartStore) return cartStore;
    if (cartItems.length === 0) return null;
    return cartItems[0].product.store ?? null;
  }, [preview?.store, cartStore, cartItems]);

  const localSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + getItemUnitPrice(item) * item.quantity,
        0
      ),
    [cartItems]
  );

  const subtotal = preview ? preview.subtotal : localSubtotal;
  const shipping = preview
    ? preview.shipping
    : deliveryType === 'pickup'
      ? 0
      : store && store.min_order_value > 0 && subtotal >= store.min_order_value
        ? 0
        : (store?.shipping_charge ?? 0);
  const discount = preview ? preview.discount_amount : 0;
  const total = preview ? preview.total : Math.max(0, subtotal + shipping - discount);
  const outOfRange = preview ? !preview.within_delivery_radius : false;
  const distanceKm = preview?.distance_km ?? null;

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    if (!authToken) {
      navigation.navigate('Auth');
      return;
    }

    setValidatingCoupon(true);
    try {
      const res = await validateCouponApi(code);
      if (res.valid && res.coupon) {
        setAppliedCouponCode(res.coupon.code);
        setAppliedCouponId(res.coupon.id);
        setCouponMsg({ text: res.message, ok: true });
      } else {
        setAppliedCouponCode(null);
        setAppliedCouponId(null);
        setCouponMsg({ text: res.message || 'Invalid coupon.', ok: false });
      }
    } catch (err: any) {
      setAppliedCouponCode(null);
      setAppliedCouponId(null);
      setCouponMsg({
        text: err?.response?.data?.message || 'Could not validate coupon.',
        ok: false,
      });
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!authToken) {
      navigation.navigate('Auth');
      return;
    }
    if (cartItems.length === 0) {
      Alert.alert('Basket Empty', 'Add items before placing an order.');
      return;
    }
    if (deliveryType === 'delivery' && !selectedAddress) {
      Alert.alert(
        'Address Required',
        'Please select or add a Malta delivery address.'
      );
      return;
    }
    if (outOfRange && store) {
      Alert.alert(
        'Outside Delivery Radius',
        `Your address is ${distanceKm?.toFixed(1)} km away. ${store.name} delivers within ${store.delivery_radius} km.`
      );
      return;
    }
    if (!orderNotes.trim()) {
      Alert.alert(
        'Order Notes Required',
        'Please add a quick delivery or preparation note (e.g. doorbell number, spice level).'
      );
      return;
    }

    setPlacingOrder(true);
    try {
      const order = await submitOrder({
        deliveryType,
        address: deliveryType === 'delivery' ? selectedAddress : null,
        pickupTimeIso:
          deliveryType === 'pickup'
            ? new Date(Date.now() + pickupMinutes * 60_000).toISOString()
            : null,
        orderNotes,
        couponId: appliedCouponId,
        couponCode: appliedCouponCode,
      });

      navigation.replace('OrderTracking', { orderId: order.id });
    } catch (err: any) {
      const firstErr =
        err?.response?.data?.errors &&
        Object.values(err.response.data.errors).flat()[0];
      const msg =
        (typeof firstErr === 'string' ? firstErr : null) ||
        err?.response?.data?.message ||
        'Unable to place your order right now. Please try again.';
      Alert.alert('Order Failed', msg);
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <ScreenLayout
      title="Checkout"
      subtitle={store ? store.name : 'Complete your order'}
      onBack={() => navigation.goBack()}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Delivery vs Self-Pickup Toggle */}
        <View style={styles.segmentWrap}>
          <TouchableOpacity
            onPress={() => setDeliveryType('delivery')}
            style={[
              styles.segmentBtn,
              deliveryType === 'delivery' && styles.segmentBtnActive,
            ]}
          >
            <Bike
              size={16}
              color={deliveryType === 'delivery' ? colors.white : colors.body}
            />
            <Text
              style={[
                styles.segmentText,
                deliveryType === 'delivery' && styles.segmentTextActive,
              ]}
            >
              Delivery
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setDeliveryType('pickup')}
            style={[
              styles.segmentBtn,
              deliveryType === 'pickup' && styles.segmentBtnActive,
            ]}
          >
            <StoreIcon
              size={16}
              color={deliveryType === 'pickup' ? colors.white : colors.body}
            />
            <Text
              style={[
                styles.segmentText,
                deliveryType === 'pickup' && styles.segmentTextActive,
              ]}
            >
              Self-Pickup
            </Text>
          </TouchableOpacity>
        </View>

        {/* Server preview warnings */}
        {preview && preview.errors.length > 0 && (
          <View style={styles.errorBanner}>
            {preview.errors.map((errText, idx) => (
              <Text key={idx} style={styles.errorBannerText}>
                • {errText}
              </Text>
            ))}
          </View>
        )}

        {/* Delivery Address Section */}
        {deliveryType === 'delivery' ? (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Delivery Address</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Addresses')}
                style={styles.inlineLink}
              >
                <Plus size={14} color={colors.primary} />
                <Text style={styles.inlineLinkText}>Manage</Text>
              </TouchableOpacity>
            </View>

            {addresses.length === 0 ? (
              <TouchableOpacity
                onPress={() => navigation.navigate('Addresses')}
                style={styles.addAddrPrompt}
              >
                <MapPin size={18} color={colors.primary} />
                <Text style={styles.addAddrPromptText}>
                  Add your Malta delivery address
                </Text>
              </TouchableOpacity>
            ) : (
              addresses.map((addr) => {
                const active = selectedAddress?.id === addr.id;
                return (
                  <TouchableOpacity
                    key={addr.id}
                    onPress={() => setSelectedAddressId(addr.id)}
                    style={[styles.addrItem, active && styles.addrItemActive]}
                  >
                    <MapPin
                      size={16}
                      color={active ? colors.primary : colors.muted}
                    />
                    <View style={styles.addrBody}>
                      <Text style={styles.addrType}>
                        {addr.type} • {addr.city}
                      </Text>
                      <Text style={styles.addrLine} numberOfLines={2}>
                        {addr.address_line_1}
                      </Text>
                      <Text style={styles.addrPhone}>{addr.phone}</Text>
                    </View>
                    {active && (
                      <CheckCircle2 size={18} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              })
            )}

            {distanceKm !== null && store && (
              <View
                style={[
                  styles.radiusPill,
                  outOfRange ? styles.radiusError : styles.radiusOk,
                ]}
              >
                <Text
                  style={[
                    styles.radiusText,
                    { color: outOfRange ? colors.danger : colors.primaryDark },
                  ]}
                >
                  {outOfRange
                    ? `Out of delivery range (${distanceKm.toFixed(1)} km > ${store.delivery_radius} km)`
                    : `Within delivery range (${distanceKm.toFixed(1)} km / ${store.delivery_radius} km max)`}
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pickup Store & Time</Text>
            {store && (
              <View style={styles.pickupStoreBox}>
                <StoreIcon size={16} color={colors.primary} />
                <View style={styles.addrBody}>
                  <Text style={styles.addrType}>{store.name}</Text>
                  <Text style={styles.addrLine}>
                    {[store.address, store.city].filter(Boolean).join(', ')}
                  </Text>
                </View>
              </View>
            )}
            <Text style={styles.helperText}>
              Pickup time must be at least 1 hour ahead during store hours
              (Europe/Malta).
            </Text>
            <View style={styles.slotGrid}>
              {PICKUP_SLOTS.map((slot) => {
                const active = pickupMinutes === slot.minutesAhead;
                return (
                  <TouchableOpacity
                    key={slot.label}
                    onPress={() => setPickupMinutes(slot.minutesAhead)}
                    style={[styles.slotChip, active && styles.slotChipActive]}
                  >
                    <Clock
                      size={12}
                      color={active ? colors.white : colors.body}
                    />
                    <Text
                      style={[styles.slotText, active && styles.slotTextActive]}
                    >
                      {slot.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Coupon Section */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Promo Coupon</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Coupons')}>
              <Text style={styles.inlineLinkText}>View Offers</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.couponRow}>
            <View style={styles.couponInputWrap}>
              <Tag size={15} color={colors.muted} />
              <TextInput
                value={couponInput}
                onChangeText={setCouponInput}
                placeholder="Enter code (e.g. WELCOME10)"
                placeholderTextColor={colors.muted}
                autoCapitalize="characters"
                style={styles.couponInput}
              />
            </View>
            <TouchableOpacity
              onPress={handleApplyCoupon}
              disabled={validatingCoupon}
              style={styles.applyBtn}
            >
              {validatingCoupon ? (
                <ActivityIndicator size="small" color={colors.accent} />
              ) : (
                <Text style={styles.applyText}>Apply</Text>
              )}
            </TouchableOpacity>
          </View>
          {couponMsg && (
            <Text
              style={[
                styles.couponFeedback,
                { color: couponMsg.ok ? colors.success : colors.danger },
              ]}
            >
              {couponMsg.text}
            </Text>
          )}
        </View>

        {/* Order Notes (Required by backend) */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Order Notes *</Text>
          <TextInput
            value={orderNotes}
            onChangeText={setOrderNotes}
            placeholder="Doorbell number, spice preference, allergies..."
            placeholderTextColor={colors.muted}
            multiline
            numberOfLines={3}
            style={styles.notesInput}
          />
        </View>

        {/* Payment Method */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Payment Method</Text>
          <View style={styles.codRow}>
            <View style={styles.codIcon}>
              <Banknote size={18} color={colors.primary} />
            </View>
            <View style={styles.addrBody}>
              <Text style={styles.addrType}>Cash on Delivery (COD)</Text>
              <Text style={styles.addrLine}>
                Pay in Euro (€) upon delivery or counter pickup
              </Text>
            </View>
            <CheckCircle2 size={18} color={colors.primary} />
          </View>
        </View>

        {/* Bill Summary */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Price Breakdown</Text>
            {previewLoading && (
              <ActivityIndicator size="small" color={colors.primary} />
            )}
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Subtotal</Text>
            <Text style={styles.val}>{formatEuro(subtotal)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Shipping</Text>
            <Text style={styles.val}>
              {shipping === 0 ? 'FREE' : formatEuro(shipping)}
            </Text>
          </View>
          {discount > 0 && (
            <View style={styles.row}>
              <Text style={[styles.label, { color: colors.success }]}>
                Coupon Discount ({appliedCouponCode})
              </Text>
              <Text style={[styles.val, { color: colors.success }]}>
                -{formatEuro(discount)}
              </Text>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.totalLabel}>Total to Pay</Text>
            <Text style={styles.totalVal}>{formatEuro(total)}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Place Order CTA */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.88}
          disabled={placingOrder || outOfRange}
          onPress={handlePlaceOrder}
          style={[
            styles.placeBtn,
            (outOfRange || placingOrder) && { opacity: 0.6 },
          ]}
        >
          {placingOrder ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.placeText}>
              Place Order • {formatEuro(total)}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: 110,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: radius.sm,
  },
  segmentBtnActive: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.body,
  },
  segmentTextActive: {
    color: colors.white,
  },
  errorBanner: {
    backgroundColor: colors.dangerSoft,
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  errorBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    ...shadow.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.heading,
  },
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  inlineLinkText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  addAddrPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
  },
  addAddrPromptText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  addrItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  addrItemActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  addrBody: {
    flex: 1,
  },
  addrType: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.heading,
  },
  addrLine: {
    fontSize: 12,
    color: colors.body,
    marginTop: 2,
  },
  addrPhone: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  radiusPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  radiusOk: {
    backgroundColor: colors.primarySoft,
  },
  radiusError: {
    backgroundColor: colors.dangerSoft,
  },
  radiusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pickupStoreBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primarySoft,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  helperText: {
    fontSize: 12,
    color: colors.muted,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 4,
  },
  slotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  slotChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  slotText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.body,
  },
  slotTextActive: {
    color: colors.white,
  },
  couponRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  couponInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  couponInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  applyBtn: {
    backgroundColor: colors.secondary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.accent,
  },
  couponFeedback: {
    fontSize: 12,
    fontWeight: '700',
  },
  notesInput: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: 13,
    color: colors.heading,
    minHeight: 74,
    textAlignVertical: 'top',
  },
  codRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  codIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 13,
    color: colors.body,
  },
  val: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  divider: {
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
    fontSize: 18,
    fontWeight: '900',
    color: colors.primary,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    ...shadow.floating,
  },
  placeBtn: {
    backgroundColor: colors.primary,
    height: 50,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeText: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.white,
  },
});
