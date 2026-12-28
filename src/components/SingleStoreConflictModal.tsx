import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { useAppStore } from '../stores/useAppStore';
import { useCartFeedback } from '../context/CartFeedbackContext';
import { colors, radius, spacing } from '../theme/theme';

export function SingleStoreConflictModal() {
  const pendingConflict = useAppStore((s) => s.pendingConflict);
  const resolveConflictAndAdd = useAppStore((s) => s.resolveConflictAndAdd);
  const dismissConflict = useAppStore((s) => s.dismissConflict);
  const { triggerAddToCart } = useCartFeedback();

  const cardScale = useRef(new Animated.Value(0.88)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!pendingConflict) return;
    cardScale.setValue(0.88);
    cardOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(cardScale, {
        toValue: 1,
        friction: 6,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [pendingConflict, cardOpacity, cardScale]);

  if (!pendingConflict) return null;

  const handleConfirm = async () => {
    const payload = {
      imageUrl: pendingConflict.product.image_url,
      productName: pendingConflict.variant
        ? `${pendingConflict.product.name} (${pendingConflict.variant.name})`
        : pendingConflict.product.name,
      quantity: pendingConflict.quantity,
    };
    await resolveConflictAndAdd();
    triggerAddToCart(payload);
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismissConflict}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.card,
            {
              opacity: cardOpacity,
              transform: [{ scale: cardScale }],
            },
          ]}
        >
          <View style={styles.iconCircle}>
            <AlertTriangle size={26} color={colors.warning} />
          </View>
          <Text style={styles.title}>Start a New Basket?</Text>
          <Text style={styles.body}>
            Your cart currently has items from{' '}
            <Text style={styles.bold}>{pendingConflict.currentStoreName}</Text>.
            You can only order from one store at a time. Clear your cart to add{' '}
            <Text style={styles.bold}>{pendingConflict.product.name}</Text> from{' '}
            <Text style={styles.bold}>{pendingConflict.newStoreName}</Text>?
          </Text>

          <View style={styles.actions}>
            <TouchableOpacity
              onPress={dismissConflict}
              style={styles.cancelBtn}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelText}>Keep Current</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleConfirm}
              style={styles.confirmBtn}
              activeOpacity={0.85}
            >
              <Text style={styles.confirmText}>Clear & Add</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    backgroundColor: colors.warningSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.heading,
    textAlign: 'center',
  },
  body: {
    fontSize: 13,
    color: colors.body,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: spacing.sm,
  },
  bold: {
    fontWeight: '800',
    color: colors.heading,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
    width: '100%',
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
  confirmBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  confirmText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
});
