import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Clock, MapPin, Star, Truck } from 'lucide-react-native';
import { Store } from '../types/models';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { AnimatedPressScale } from './AnimatedPressScale';

interface StoreCardProps {
  store: Store;
  onPress: () => void;
  compact?: boolean;
}

export function StoreCard({ store, onPress, compact = true }: StoreCardProps) {
  const locationLabel = store.city || store.address || 'Malta';
  const radiusLabel =
    store.delivery_radius > 0
      ? `${store.delivery_radius} km radius`
      : 'Local delivery';
  const ratingLabel = store.rating > 0 ? store.rating.toFixed(1) : 'New';
  const etaLabel = store.eta_minutes || '25–35 min';

  return (
    <AnimatedPressScale
      onPress={onPress}
      style={compact ? styles.cardCompact : styles.cardFull}
    >
      <View style={styles.card}>
        <View style={styles.imageWrap}>
        <Image source={{ uri: store.image_url }} style={styles.image} />
        <View style={styles.ratingBadge}>
          <Star size={11} color={colors.star} fill={colors.star} />
          <Text style={styles.ratingText}>{ratingLabel}</Text>
        </View>
        <View
          style={[
            styles.statusPill,
            { backgroundColor: store.status ? colors.primary : colors.danger },
          ]}
        >
          <Text style={styles.statusText}>
            {store.status ? 'OPEN' : 'CLOSED'}
          </Text>
        </View>
      </View>

      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>
          {store.name}
        </Text>

        <View style={styles.metaRow}>
          <MapPin size={12} color={colors.muted} />
          <Text style={styles.metaText} numberOfLines={1}>
            {locationLabel} • {radiusLabel}
          </Text>
        </View>

        <View style={styles.footerRow}>
          <View style={styles.tag}>
            <Clock size={11} color={colors.primary} />
            <Text style={styles.tagText}>{etaLabel}</Text>
          </View>
          <View style={styles.tag}>
            <Truck size={11} color={colors.body} />
            <Text style={styles.tagTextMuted} numberOfLines={1}>
              {formatEuro(store.shipping_charge)}
              {store.min_order_value > 0
                ? ` • Free >${formatEuro(store.min_order_value)}`
                : ''}
            </Text>
          </View>
        </View>
      </View>
      </View>
    </AnimatedPressScale>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow.card,
  },
  cardCompact: {
    width: 248,
  },
  cardFull: {
    width: '100%',
  },
  imageWrap: {
    height: 118,
    backgroundColor: colors.surfaceAlt,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  ratingBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.white,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.heading,
  },
  statusPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: 0.5,
  },
  content: {
    padding: spacing.md,
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.heading,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  metaText: {
    fontSize: 12,
    color: colors.body,
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceAlt,
    gap: spacing.xs,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  tagTextMuted: {
    fontSize: 11,
    color: colors.body,
  },
});
