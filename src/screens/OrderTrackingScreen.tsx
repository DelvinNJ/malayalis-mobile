import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Clock, MapPin, Star, Store as StoreIcon } from 'lucide-react-native';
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

  const order = useAppStore((s) =>
    s.orders.find((o) => o.id === route.params.orderId)
  );
  const advanceOrderStatusDemo = useAppStore((s) => s.advanceOrderStatusDemo);
  const markOrderItemReviewed = useAppStore((s) => s.markOrderItemReviewed);

  const [reviewModalItem, setReviewModalItem] = useState<{
    productId: number;
    productName: string;
  } | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  if (!order) {
    return (
      <ScreenLayout title="Order" onBack={() => navigation.goBack()}>
        <View style={styles.missingWrap}>
          <Text style={styles.missingText}>Order not found.</Text>
        </View>
      </ScreenLayout>
    );
  }

  const submitReview = () => {
    if (!reviewModalItem) return;
    markOrderItemReviewed(order.id, reviewModalItem.productId);
    setReviewModalItem(null);
    setComment('');
    setRating(5);
    Alert.alert('Thank you!', 'Your verified product review has been submitted.');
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
      >
        {/* Status & ETA Card */}
        <View style={styles.card}>
          <View style={styles.etaTop}>
            <View>
              <Text style={styles.cardTitle}>Live Order Status</Text>
              <Text style={styles.etaSub}>
                Updates automatically via Reverb WebSockets
              </Text>
            </View>
            {order.estimated_delivery_time &&
              order.status !== 'delivered' &&
              order.status !== 'cancelled' && (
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

          {/* Interactive Preview Helper (removed once Reverb API is wired) */}
          {order.status !== 'delivered' && order.status !== 'cancelled' && (
            <TouchableOpacity
              onPress={() => advanceOrderStatusDemo(order.id)}
              style={styles.demoBtn}
              activeOpacity={0.85}
            >
              <Text style={styles.demoBtnText}>
                Preview Next Status Step (UI Demo)
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Store & Delivery Address */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Fulfillment Details</Text>
          <View style={styles.infoRow}>
            <StoreIcon size={16} color={colors.primary} />
            <View style={styles.flex}>
              <Text style={styles.infoBold}>{order.store_name}</Text>
              <Text style={styles.infoSub}>{order.store_address}</Text>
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
                  ? order.address_summary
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
          <Text style={styles.cardTitle}>Items & Receipt ({order.payment_method})</Text>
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

      {/* Review Modal */}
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
                onPress={submitReview}
                style={styles.submitBtn}
              >
                <Text style={styles.submitText}>Submit Review</Text>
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
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.heading,
  },
  etaSub: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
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
  demoBtn: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  demoBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primaryDark,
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
