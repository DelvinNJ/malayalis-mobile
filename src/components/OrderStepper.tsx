import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import {
  Bike,
  Check,
  ChefHat,
  Clock,
  PackageCheck,
  XCircle,
} from 'lucide-react-native';
import { OrderStatus } from '../types/models';
import { colors, radius, spacing } from '../theme/theme';

interface OrderStepperProps {
  status: OrderStatus;
  deliveryType: 'delivery' | 'pickup';
}

export function OrderStepper({ status, deliveryType }: OrderStepperProps) {
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.65)).current;

  useEffect(() => {
    if (status === 'delivered' || status === 'cancelled') {
      return;
    }

    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulseScale, {
            toValue: 1.75,
            duration: 1300,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(pulseScale, {
            toValue: 1,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pulseOpacity, {
            toValue: 0,
            duration: 1300,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0.65,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    loop.start();
    return () => loop.stop();
  }, [pulseOpacity, pulseScale, status]);

  if (status === 'cancelled') {
    return (
      <View style={styles.cancelledBox}>
        <XCircle size={22} color={colors.danger} />
        <View style={styles.cancelledTextWrap}>
          <Text style={styles.cancelledTitle}>Order Cancelled</Text>
          <Text style={styles.cancelledSub}>
            This order was cancelled and will not be fulfilled.
          </Text>
        </View>
      </View>
    );
  }

  const steps: { key: OrderStatus; label: string; desc: string }[] =
    deliveryType === 'pickup'
      ? [
          { key: 'pending', label: 'Order Placed', desc: 'Waiting for store confirmation' },
          { key: 'processing', label: 'Preparing', desc: 'Store is preparing your order' },
          { key: 'ready_for_pickup', label: 'Ready for Pickup', desc: 'Collect at the store counter' },
          { key: 'delivered', label: 'Completed', desc: 'Order collected — enjoy!' },
        ]
      : [
          { key: 'pending', label: 'Order Placed', desc: 'Sent to store kitchen' },
          { key: 'processing', label: 'Preparing', desc: 'Freshly preparing your items' },
          { key: 'ready_for_pickup', label: 'Ready for Courier', desc: 'Matching nearest delivery partner' },
          { key: 'picked_up', label: 'Out for Delivery', desc: 'Courier is on the way to you' },
          { key: 'delivered', label: 'Delivered', desc: 'Order completed — enjoy!' },
        ];

  const orderRank: Record<OrderStatus, number> = {
    pending: 0,
    processing: 1,
    ready_for_pickup: 2,
    picked_up: 3,
    delivered: 4,
    cancelled: -1,
  };

  const currentRank = orderRank[status];

  const renderIcon = (key: OrderStatus, done: boolean, active: boolean) => {
    const color = done || active ? colors.white : colors.muted;
    if (done) return <Check size={14} color={colors.white} strokeWidth={3} />;
    switch (key) {
      case 'pending':
        return <Clock size={14} color={color} />;
      case 'processing':
        return <ChefHat size={14} color={color} />;
      case 'ready_for_pickup':
        return <PackageCheck size={14} color={color} />;
      case 'picked_up':
        return <Bike size={14} color={color} />;
      default:
        return <Check size={14} color={color} />;
    }
  };

  return (
    <View style={styles.wrap}>
      {steps.map((step, index) => {
        const stepRank = orderRank[step.key];
        const done = currentRank > stepRank || (step.key === 'delivered' && status === 'delivered');
        const active = currentRank === stepRank && !done;
        const isLast = index === steps.length - 1;

        return (
          <View key={step.key} style={styles.row}>
            <View style={styles.railCol}>
              <View style={styles.dotWrap}>
                {active && (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.activeHalo,
                      {
                        opacity: pulseOpacity,
                        transform: [{ scale: pulseScale }],
                      },
                    ]}
                  />
                )}
                <View
                  style={[
                    styles.dot,
                    done && styles.dotDone,
                    active && styles.dotActive,
                  ]}
                >
                  {renderIcon(step.key, done, active)}
                </View>
              </View>
              {!isLast && (
                <View
                  style={[styles.line, done && styles.lineDone]}
                />
              )}
            </View>
            <View style={styles.stepContent}>
              <Text
                style={[
                  styles.stepLabel,
                  (done || active) && styles.stepLabelActive,
                ]}
              >
                {step.label}
              </Text>
              <Text style={styles.stepDesc}>{step.desc}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingVertical: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    minHeight: 54,
  },
  railCol: {
    width: 32,
    alignItems: 'center',
  },
  dotWrap: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeHalo: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(19, 110, 67, 0.35)',
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dotActive: {
    backgroundColor: colors.secondary,
    borderColor: colors.accent,
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  lineDone: {
    backgroundColor: colors.primary,
  },
  stepContent: {
    flex: 1,
    paddingLeft: spacing.md,
    paddingBottom: spacing.md,
  },
  stepLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.muted,
  },
  stepLabelActive: {
    color: colors.heading,
  },
  stepDesc: {
    fontSize: 12,
    color: colors.body,
    marginTop: 2,
  },
  cancelledBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.dangerSoft,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  cancelledTextWrap: {
    flex: 1,
  },
  cancelledTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.danger,
  },
  cancelledSub: {
    fontSize: 12,
    color: colors.body,
    marginTop: 2,
  },
});
