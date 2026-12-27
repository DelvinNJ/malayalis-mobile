import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, Plus, Star } from 'lucide-react-native';
import { Product } from '../types/models';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { AnimatedPressScale } from './AnimatedPressScale';
import { useCartFeedback } from '../context/CartFeedbackContext';
import { useAppStore } from '../stores/useAppStore';

interface ProductCardProps {
  product: Product;
  onPress: () => void;
  onQuickAdd: () => boolean | void;
}

export function ProductCard({
  product,
  onPress,
  onQuickAdd,
}: ProductCardProps) {
  const { triggerAddToCart } = useCartFeedback();
  const inCartQty = useAppStore((s) =>
    s.cartItems
      .filter((i) => i.product.id === product.id)
      .reduce((sum, i) => sum + i.quantity, 0)
  );

  const addBtnRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const addScale = useRef(new Animated.Value(1)).current;
  const checkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    return () => {
      if (checkTimerRef.current) {
        clearTimeout(checkTimerRef.current);
      }
    };
  }, []);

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

  const handleQuickAdd = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();

    const added = onQuickAdd();
    if (added === false) {
      return;
    }

    // Spring pop on the + button & brief checkmark state
    addScale.stopAnimation();
    Animated.sequence([
      Animated.spring(addScale, {
        toValue: 0.78,
        friction: 6,
        tension: 260,
        useNativeDriver: true,
      }),
      Animated.spring(addScale, {
        toValue: 1.14,
        friction: 4,
        tension: 220,
        useNativeDriver: true,
      }),
      Animated.spring(addScale, {
        toValue: 1,
        friction: 5,
        tension: 180,
        useNativeDriver: true,
      }),
    ]).start();

    setJustAdded(true);
    if (checkTimerRef.current) {
      clearTimeout(checkTimerRef.current);
    }
    checkTimerRef.current = setTimeout(() => setJustAdded(false), 900);

    // Launch parabolic flying product thumbnail straight to the Cart tab icon
    if (addBtnRef.current) {
      addBtnRef.current.measureInWindow((x, y, width, height) => {
        triggerAddToCart({
          imageUrl: product.image_url,
          productName: product.name,
          quantity: 1,
          startPoint:
            width > 0 && height > 0
              ? { x: x + width / 2, y: y + height / 2 }
              : null,
        });
      });
    } else {
      triggerAddToCart({
        imageUrl: product.image_url,
        productName: product.name,
        quantity: 1,
      });
    }
  };

  return (
    <AnimatedPressScale
      onPress={onPress}
      style={styles.cardOuter}
      innerStyle={styles.cardOuter}
    >
      <View style={styles.card}>
        <View style={styles.imageWrap}>
          <Image source={{ uri: product.image_url }} style={styles.image} />
          {hasDiscount && (
            <View style={styles.saleBadge}>
              <Text style={styles.saleText}>SALE</Text>
            </View>
          )}
          {inCartQty > 0 && (
            <View style={styles.inCartPill}>
              <Check size={10} color={colors.accent} strokeWidth={3} />
              <Text style={styles.inCartText}>{inCartQty} in cart</Text>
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
          <View>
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
          </View>

          <View style={styles.footer}>
            <View>
              <Text style={styles.price}>{formatEuro(displayPrice)}</Text>
              {hasDiscount && (
                <Text style={styles.oldPrice}>{formatEuro(product.price)}</Text>
              )}
            </View>

            <View ref={addBtnRef} collapsable={false}>
              <Animated.View style={{ transform: [{ scale: addScale }] }}>
                <TouchableOpacity
                  onPress={handleQuickAdd}
                  activeOpacity={0.85}
                  style={[styles.addBtn, justAdded && styles.addBtnAdded]}
                  accessibilityLabel={`Add ${product.name} to cart`}
                >
                  {justAdded ? (
                    <Check size={17} color={colors.accent} strokeWidth={3} />
                  ) : (
                    <Plus size={18} color={colors.white} strokeWidth={2.5} />
                  )}
                </TouchableOpacity>
              </Animated.View>
            </View>
          </View>
        </View>
      </View>
    </AnimatedPressScale>
  );
}

const styles = StyleSheet.create({
  cardOuter: {
    flex: 1,
  },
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
  inCartPill: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.primary,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.full,
    ...shadow.card,
  },
  inCartText: {
    fontSize: 9,
    fontWeight: '900',
    color: colors.white,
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
  addBtnAdded: {
    backgroundColor: colors.secondary,
  },
});
