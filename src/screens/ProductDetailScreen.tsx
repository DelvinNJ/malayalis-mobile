import React, { useMemo, useState } from 'react';
import {
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Store as StoreIcon,
} from 'lucide-react-native';
import { PRODUCTS } from '../data/mockData';
import { useAppStore } from '../stores/useAppStore';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { RootStackParamList } from '../navigation/types';
import { ProductVariant } from '../types/models';

const SCREEN_WIDTH = Dimensions.get('window').width;

type Route = RouteProp<RootStackParamList, 'ProductDetail'>;
type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ProductDetailScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const addToCart = useAppStore((s) => s.addToCart);

  const product =
    PRODUCTS.find((p) => p.id === route.params.productId) ?? PRODUCTS[0];

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    product.variants.length > 0 ? product.variants[0] : null
  );
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const unitPrice = selectedVariant
    ? selectedVariant.sale_price
    : (product.sale_price ?? product.price);
  const originalPrice = selectedVariant ? selectedVariant.price : product.price;
  const hasDiscount = unitPrice < originalPrice;
  const lineTotal = unitPrice * quantity;

  const related = useMemo(
    () =>
      PRODUCTS.filter(
        (p) => p.id !== product.id && p.store_id === product.store_id
      ).slice(0, 4),
    [product]
  );

  const handleAdd = () => {
    const ok = addToCart(product, selectedVariant, quantity);
    if (ok) {
      setAddedFeedback(true);
      setTimeout(() => setAddedFeedback(false), 1400);
    }
  };

  return (
    <ScreenLayout
      title={product.name}
      subtitle={product.store_name}
      onBack={() => navigation.goBack()}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Image Gallery */}
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={styles.gallery}
        >
          {(product.gallery.length > 0 ? product.gallery : [product.image_url]).map(
            (uri, idx) => (
              <Image
                key={idx}
                source={{ uri }}
                style={styles.galleryImage}
              />
            )
          )}
        </ScrollView>

        <View style={styles.content}>
          {/* Store Pill & Rating */}
          <View style={styles.topMetaRow}>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('StoreDetail', { storeId: product.store_id })
              }
              style={styles.storeChip}
            >
              <StoreIcon size={13} color={colors.primary} />
              <Text style={styles.storeChipText}>{product.store_name}</Text>
            </TouchableOpacity>
            <View style={styles.ratingBox}>
              <Star size={13} color={colors.star} fill={colors.star} />
              <Text style={styles.ratingText}>
                {product.rating.toFixed(1)} ({product.reviews_count})
              </Text>
            </View>
          </View>

          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.unit}>{product.unit}</Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatEuro(unitPrice)}</Text>
            {hasDiscount && (
              <Text style={styles.oldPrice}>{formatEuro(originalPrice)}</Text>
            )}
          </View>

          {/* Variant Selector */}
          {product.variants.length > 0 && (
            <View style={styles.block}>
              <Text style={styles.blockTitle}>Choose Option</Text>
              <View style={styles.variantList}>
                {product.variants.map((variant) => {
                  const active = selectedVariant?.id === variant.id;
                  return (
                    <TouchableOpacity
                      key={variant.id}
                      onPress={() => setSelectedVariant(variant)}
                      activeOpacity={0.85}
                      style={[
                        styles.variantCard,
                        active && styles.variantCardActive,
                      ]}
                    >
                      <View style={styles.variantLeft}>
                        <View
                          style={[
                            styles.radioOuter,
                            active && styles.radioOuterActive,
                          ]}
                        >
                          {active && <View style={styles.radioInner} />}
                        </View>
                        <Text
                          style={[
                            styles.variantName,
                            active && styles.variantNameActive,
                          ]}
                        >
                          {variant.name}
                        </Text>
                      </View>
                      <Text style={styles.variantPrice}>
                        {formatEuro(variant.sale_price)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Description */}
          <View style={styles.block}>
            <Text style={styles.blockTitle}>About This Item</Text>
            <Text style={styles.description}>{product.description}</Text>
          </View>

          {/* Customer Reviews */}
          <View style={styles.block}>
            <Text style={styles.blockTitle}>
              Verified Reviews ({product.reviews.length})
            </Text>
            {product.reviews.length === 0 ? (
              <Text style={styles.noReviews}>
                Be the first to review after your order is delivered.
              </Text>
            ) : (
              product.reviews.map((rev) => (
                <View key={rev.id} style={styles.reviewCard}>
                  <View style={styles.reviewTop}>
                    <Text style={styles.reviewAuthor}>{rev.user_name}</Text>
                    <Text style={styles.reviewDate}>{rev.created_at}</Text>
                  </View>
                  <View style={styles.starsRow}>
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        size={12}
                        color={colors.star}
                        fill={colors.star}
                      />
                    ))}
                  </View>
                  <Text style={styles.reviewComment}>{rev.comment}</Text>
                </View>
              ))
            )}
          </View>

          {/* More From Store */}
          {related.length > 0 && (
            <View style={styles.block}>
              <Text style={styles.blockTitle}>More from {product.store_name}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.relatedRow}
              >
                {related.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() =>
                      navigation.push('ProductDetail', { productId: item.id })
                    }
                    style={styles.relatedCard}
                  >
                    <Image
                      source={{ uri: item.image_url }}
                      style={styles.relatedImg}
                    />
                    <Text style={styles.relatedName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.relatedPrice}>
                      {formatEuro(item.sale_price ?? item.price)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Sticky Add-to-Cart Bar */}
      <View
        style={[
          styles.stickyBar,
          { paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <View style={styles.qtyBox}>
          <TouchableOpacity
            onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            style={styles.qtyBtn}
          >
            <Minus size={16} color={colors.heading} />
          </TouchableOpacity>
          <Text style={styles.qtyText}>{quantity}</Text>
          <TouchableOpacity
            onPress={() => setQuantity((q) => Math.min(99, q + 1))}
            style={styles.qtyBtn}
          >
            <Plus size={16} color={colors.heading} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handleAdd}
          style={[
            styles.addCta,
            addedFeedback && { backgroundColor: colors.secondary },
          ]}
        >
          {addedFeedback ? (
            <>
              <Check size={18} color={colors.accent} />
              <Text style={[styles.addCtaText, { color: colors.accent }]}>
                Added to Basket!
              </Text>
            </>
          ) : (
            <>
              <ShoppingBag size={18} color={colors.white} />
              <Text style={styles.addCtaText}>
                Add to Cart • {formatEuro(lineTotal)}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 110,
  },
  gallery: {
    height: 260,
    backgroundColor: colors.surfaceAlt,
  },
  galleryImage: {
    width: SCREEN_WIDTH,
    height: 260,
  },
  content: {
    padding: spacing.lg,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  storeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  storeChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  name: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.heading,
    marginTop: spacing.md,
    letterSpacing: -0.4,
  },
  unit: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  price: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.primary,
  },
  oldPrice: {
    fontSize: 15,
    color: colors.muted,
    textDecorationLine: 'line-through',
  },
  block: {
    marginTop: spacing.xl,
  },
  blockTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.heading,
    marginBottom: spacing.sm,
  },
  variantList: {
    gap: spacing.sm,
  },
  variantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  variantCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  variantLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: colors.primary,
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  variantName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.heading,
  },
  variantNameActive: {
    fontWeight: '800',
    color: colors.primaryDark,
  },
  variantPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.heading,
  },
  description: {
    fontSize: 14,
    color: colors.body,
    lineHeight: 22,
  },
  noReviews: {
    fontSize: 13,
    color: colors.muted,
  },
  reviewCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  reviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reviewAuthor: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.heading,
  },
  reviewDate: {
    fontSize: 11,
    color: colors.muted,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 2,
    marginVertical: 4,
  },
  reviewComment: {
    fontSize: 13,
    color: colors.body,
    lineHeight: 19,
  },
  relatedRow: {
    gap: spacing.md,
  },
  relatedCard: {
    width: 136,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    paddingBottom: spacing.sm,
  },
  relatedImg: {
    width: '100%',
    height: 88,
  },
  relatedName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.heading,
    paddingHorizontal: spacing.sm,
    marginTop: 6,
  },
  relatedPrice: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.primary,
    paddingHorizontal: spacing.sm,
    marginTop: 2,
  },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadow.floating,
  },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 4,
  },
  qtyBtn: {
    width: 34,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    width: 28,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    color: colors.heading,
  },
  addCta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    height: 46,
    borderRadius: radius.md,
  },
  addCtaText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
});
