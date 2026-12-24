import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Clock,
  MapPin,
  Radio,
  Star,
  Store as StoreIcon,
} from 'lucide-react-native';
import { subscribeToUserOrders } from '../realtime/reverbClient';
import { useAppStore } from '../stores/useAppStore';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { OrderStepper } from '../components/OrderStepper';
import { RootStackParamList } from '../navigation/types';

type Route = RouteProp<RootStackParamList, 'OrderTracking'>;
type Nav = NativeStackNavigationProp<RootStackParamList>;

export function OrderTrackingScreen() {
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();

  const user = useAppStore((s) => s.user);
  const authToken = useAppStore((s) => s.authToken);
  const realtimeConfig = useAppStore((s) => s.realtimeConfig);
  const order = useAppStore((s) =>
    s.orders.find((o) => o.id === route.params.orderId)
  );
  const fetchSingleOrder = useAppStore((s) => s.fetchSingleOrder);
  const applyRealtimeOrderStatus = useAppStore(
    (s) => s.applyRealtimeOrderStatus
  );
  const submitOrderReview = useAppStore((s) => s.submitOrderReview);

  const [refreshing, setRefreshing] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [reviewModalItem, setReviewModalItem] = useState<{
    productId: number;
    productName: string;
  } | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadOrder = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchSingleOrder(route.params.orderId);
    } finally {
      setRefreshing(false);
    }
  }, [fetchSingleOrder, route.params.orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const isActiveOrder =
    order !== undefined &&
    ['pending', 'processing', 'ready_for_pickup', 'picked_up'].includes(
      order.status
    );

  // Live Reverb WebSocket subscription + 15s fallback poll while order is active
  useEffect(() => {
    if (!authToken || !user?.id || !isActiveOrder) {
      setWsConnected(false);
      return;
    }

    const unsubscribe = subscribeToUserOrders({
      userId: user.id,
      realtimeConfig,
      onConnectionChange: setWsConnected,
      onOrderStatusUpdated: (event) => {
        applyRealtimeOrderStatus(
          event.order.id,
          event.order.status,
          event.order.delivery_status
        );
        if (event.order.id === route.params.orderId) {
          fetchSingleOrder(route.params.orderId);
        }
      },
    });

    const pollInterval = setInterval(() => {
      fetchSingleOrder(route.params.orderId);
    }, 15000);

    return () => {
      unsubscribe();
      clearInterval(pollInterval);
    };
  }, [
    authToken,
    user?.id,
    isActiveOrder,
    realtimeConfig,
    route.params.orderId,
    applyRealtimeOrderStatus,
    fetchSingleOrder,
  ]);

  if (!order) {
    return (
      <ScreenLayout title="Order" onBack={() => navigation.goBack()}>
        <View style={styles.missingWrap}>
          {refreshing ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : (
            <Text style={styles.missingText}>Order not found.</Text>
          )}
        </View>
      </ScreenLayout>
    );
  }

  const handleSubmitReview = async () => {
    if (!reviewModalItem) return;
    setSubmittingReview(true);
    try {
      await submitOrderReview({
        orderId: order.id,
        productId: reviewModalItem.productId,
        rating,
        comment,
      });
      setReviewModalItem(null);
      setComment('');
      setRating(5);
      Alert.alert(
        'Thank you!',
        'Your verified product review has been submitted.'
      );
    } catch (err: any) {
      Alert.alert(
        'Review Failed',
        err?.response?.data?.message || 'Could not submit your review.'
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <ScreenLayout
      title={`Order #${order.order_number}`}
      subtitle={order.store_name}
      headerVariant="brand"
      onBack={() => navigation.goBack()}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={loadOrder}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Status & ETA Card */}
        <View style={styles.card}>
          <View style={styles.etaTop}>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Live Order Status</Text>
              <View style={styles.liveRow}>
                <Radio
                  size={12}
                  color={wsConnected ? colors.success : colors.muted}
                />
                <Text style={styles.etaSub}>
                  {!isActiveOrder
                    ? 'Order completed'
                    : wsConnected
                      ? 'Live Reverb WebSocket connected'
                      : 'Auto-updating every 15s (pull to refresh)'}
                </Text>
              </View>
            </View>
            {order.estimated_delivery_time && isActiveOrder && (
              <View style={styles.etaBadge}>
                <Clock size={12} color={colors.secondary} />
                <Text style={styles.etaBadgeText}>
                  ~{order.estimated_delivery_time} min
                </Text>
              </View>
            )}
          </View>

          <OrderStepper
            status={order.status}
            deliveryType={order.delivery_type}
          />
        </View>

        {/* Store & Delivery Address */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Fulfillment Details</Text>
          <View style={styles.infoRow}>
            <StoreIcon size={16} color={colors.primary} />
            <View style={styles.flex}>
              <Text style={styles.infoBold}>{order.store_name}</Text>
              {Boolean(order.store_address) && (
                <Text style={styles.infoSub}>{order.store_address}</Text>
              )}
            </View>
          </View>
          <View style={styles.infoRow}>
            <MapPin size={16} color={colors.info} />
            <View style={styles.flex}>
              <Text style={styles.infoBold}>
                {order.delivery_type === 'delivery'
                  ? 'Delivery Address'
                  : 'Self-Pickup Slot'}
              </Text>
              <Text style={styles.infoSub}>
                {order.delivery_type === 'delivery'
                  ? order.address_summary || 'Malta'
                  : order.pickup_time || 'Scheduled pickup'}
              </Text>
            </View>
          </View>
          {order.order_notes ? (
            <View style={styles.notesBox}>
              <Text style={styles.notesLabel}>Your Note:</Text>
              <Text style={styles.notesVal}>{order.order_notes}</Text>
            </View>
          ) : null}
        </View>

        {/* Receipt & Item Reviews */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Items & Receipt ({order.payment_method})
          </Text>
          {order.items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.flex}>
                <Text style={styles.itemName}>
                  {item.quantity}x {item.product_name}
                </Text>
                {item.variant_name && (
                  <Text style={styles.itemVar}>{item.variant_name}</Text>
                )}
              </View>
              <View style={styles.itemRight}>
                <Text style={styles.itemPrice}>
                  {formatEuro(item.price * item.quantity)}
                </Text>
                {order.status === 'delivered' && !item.reviewed && (
                  <TouchableOpacity
                    onPress={() =>
                      setReviewModalItem({
                        productId: item.product_id,
                        productName: item.product_name,
                      })
                    }
                    style={styles.rateBtn}
                  >
                    <Star size={11} color={colors.primary} />
                    <Text style={styles.rateBtnText}>Rate</Text>
                  </TouchableOpacity>
                )}
                {item.reviewed && (
                  <Text style={styles.reviewedText}>Reviewed ✓</Text>
                )}
              </View>
            </View>
          ))}

          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryVal}>{formatEuro(order.subtotal)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Shipping</Text>
            <Text style={styles.summaryVal}>
              {order.shipping === 0 ? 'FREE' : formatEuro(order.shipping)}
            </Text>
          </View>
          {order.discount_amount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.success }]}>
                Discount
              </Text>
              <Text style={[styles.summaryVal, { color: colors.success }]}>
                -{formatEuro(order.discount_amount)}
              </Text>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalVal}>{formatEuro(order.total)}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Verified Review Modal */}
      <Modal
        visible={reviewModalItem !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setReviewModalItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Rate Your Item</Text>
            <Text style={styles.modalSub}>{reviewModalItem?.productName}</Text>

            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((n) => (
                <TouchableOpacity key={n} onPress={() => setRating(n)}>
                  <Star
                    size={32}
                    color={colors.star}
                    fill={n <= rating ? colors.star : 'transparent'}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Share how it tasted or arrived (optional)..."
              placeholderTextColor={colors.muted}
              multiline
              style={styles.reviewInput}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setReviewModalItem(null)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSubmitReview}
                disabled={submittingReview}
                style={styles.submitBtn}
              >
                {submittingReview ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.submitText}>Submit Review</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  missingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missingText: {
    fontSize: 15,
    color: colors.muted,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
    ...shadow.card,
  },
  etaTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.heading,
  },
  etaSub: {
    fontSize: 11,
    color: colors.muted,
  },
  etaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accent,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  etaBadgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: colors.secondary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  infoBold: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.heading,
  },
  infoSub: {
    fontSize: 12,
    color: colors.body,
    marginTop: 2,
  },
  notesBox: {
    backgroundColor: colors.warningSoft,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.warning,
  },
  notesVal: {
    fontSize: 12,
    color: colors.heading,
    marginTop: 2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  itemName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  itemVar: {
    fontSize: 11,
    color: colors.muted,
  },
  itemRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.heading,
  },
  rateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  rateBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
  },
  reviewedText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.heading,
  },
  modalSub: {
    fontSize: 13,
    color: colors.body,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  reviewInput: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    minHeight: 84,
    textAlignVertical: 'top',
    fontSize: 13,
    color: colors.heading,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.body,
  },
  submitBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  submitText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
});
