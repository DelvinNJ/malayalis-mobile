import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Plus, Star } from 'lucide-react-native';
import { Product } from '../types/models';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';

interface ProductCardProps {
  product: Product;
  onPress: () => void;
  onQuickAdd: () => void;
}

export function ProductCard({
  product,
  onPress,
  onQuickAdd,
}: ProductCardProps) {
  const displayPrice = product.sale_price ?? product.price;
  const hasDiscount =
    product.sale_price !== null && product.sale_price < product.price;
  const unitParts: string[] = [];
  if (product.unit) {
    unitParts.push(product.unit);
  }
  if (product.variants.length > 0) {
    unitParts.push(`${product.variants.length} options`);
  }

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={styles.card}
    >
      <View style={styles.imageWrap}>
        <Image source={{ uri: product.image_url }} style={styles.image} />
        {hasDiscount && (
          <View style={styles.saleBadge}>
            <Text style={styles.saleText}>SALE</Text>
          </View>
        )}
        {product.rating > 0 && (
          <View style={styles.ratingPill}>
            <Star size={10} color={colors.star} fill={colors.star} />
            <Text style={styles.ratingText}>{product.rating.toFixed(1)}</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.storeName} numberOfLines={1}>
          {product.store_name || 'iUMAMi Partner'}
        </Text>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        {unitParts.length > 0 && (
          <Text style={styles.unit} numberOfLines={1}>
            {unitParts.join(' • ')}
          </Text>
        )}

        <View style={styles.footer}>
          <View>
            <Text style={styles.price}>{formatEuro(displayPrice)}</Text>
            {hasDiscount && (
              <Text style={styles.oldPrice}>{formatEuro(product.price)}</Text>
            )}
          </View>

          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              onQuickAdd();
            }}
            activeOpacity={0.8}
            style={styles.addBtn}
            accessibilityLabel={`Add ${product.name} to cart`}
          >
            <Plus size={18} color={colors.white} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow.card,
  },
  imageWrap: {
    height: 122,
    backgroundColor: colors.surfaceAlt,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  saleBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: colors.accent,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  saleText: {
    fontSize: 9,
    fontWeight: '900',
    color: colors.secondary,
    letterSpacing: 0.5,
  },
  ratingPill: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  ratingText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.heading,
  },
  body: {
    padding: spacing.md,
    flex: 1,
    justifyContent: 'space-between',
  },
  storeName: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  name: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.heading,
    marginTop: 2,
    lineHeight: 18,
  },
  unit: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 3,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  price: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.heading,
  },
  oldPrice: {
    fontSize: 11,
    color: colors.muted,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
