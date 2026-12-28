import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  RefreshControl,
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
  WifiOff,
} from 'lucide-react-native';
import { fetchProductDetail } from '../api/catalogApi';
import { useAppStore } from '../stores/useAppStore';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { EmptyState } from '../components/EmptyState';
import { ProductDetailSkeleton } from '../components/SkeletonLoader';
import { AnimatedPressScale } from '../components/AnimatedPressScale';
import { useCartFeedback } from '../context/CartFeedbackContext';
import { RootStackParamList } from '../navigation/types';
import { Product, ProductVariant } from '../types/models';

const SCREEN_WIDTH = Dimensions.get('window').width;

type Route = RouteProp<RootStackParamList, 'ProductDetail'>;
type Nav = NativeStackNavigationProp<RootStackParamList>;

function stripHtmlFallback(text: string): string {
  return text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function ProductDetailScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const addToCart = useAppStore((s) => s.addToCart);
  const { triggerAddToCart } = useCartFeedback();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] =
    useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const addCtaRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const ctaScale = useRef(new Animated.Value(1)).current;
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const loadDetail = useCallback(async () => {
    if (!route.params.slug) {
      setErrorMsg('Product slug was not provided.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchProductDetail(route.params.slug);
      setProduct(data.product);
      setRelated(data.related_products);
      if (data.product.variants.length > 0) {
        const preselected = route.params.initialVariantId
          ? data.product.variants.find(
              (v) => v.id === route.params.initialVariantId
            )
          : undefined;
        setSelectedVariant(preselected ?? data.product.variants[0]);
      } else {
        setSelectedVariant(null);
      }
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message || 'Unable to load product details.'
      );
    } finally {
      setLoading(false);
    }
  }, [route.params.slug, route.params.initialVariantId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const unitPrice = product
    ? selectedVariant
      ? (selectedVariant.sale_price ?? selectedVariant.price)
      : (product.sale_price ?? product.price)
    : 0;
  const originalPrice = product
    ? selectedVariant
      ? selectedVariant.price
      : product.price
    : 0;
  const hasDiscount = unitPrice < originalPrice;
  const lineTotal = unitPrice * quantity;

  const descriptionText = product
    ? (product.plain_description ?? stripHtmlFallback(product.description || ''))
    : '';

  const handleAdd = () => {
    if (!product) return;
    const ok = addToCart(product, selectedVariant, quantity);
    if (!ok) return;

    ctaScale.stopAnimation();
    Animated.sequence([
      Animated.spring(ctaScale, {
        toValue: 0.92,
        friction: 6,
        tension: 260,
        useNativeDriver: true,
      }),
      Animated.spring(ctaScale, {
        toValue: 1.04,
        friction: 5,
        tension: 200,
        useNativeDriver: true,
      }),
      Animated.spring(ctaScale, {
        toValue: 1,
        friction: 5,
        tension: 160,
        useNativeDriver: true,
      }),
    ]).start();

    setAddedFeedback(true);
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = setTimeout(() => setAddedFeedback(false), 1400);

    const payloadBase = {
      imageUrl: product.image_url,
      productName: selectedVariant
        ? `${product.name} (${selectedVariant.name})`
        : product.name,
      quantity,
    };

    if (addCtaRef.current) {
      addCtaRef.current.measureInWindow((x, y, width, height) => {
        triggerAddToCart({
          ...payloadBase,
          startPoint:
            width > 0 && height > 0
              ? { x: x + width / 2, y: y + height / 2 }
              : null,
        });
      });
    } else {
      triggerAddToCart(payloadBase);
    }
  };

  return (
    <ScreenLayout
      title={product?.name || 'Product Details'}
      subtitle={product?.store_name}
      onBack={() => navigation.goBack()}
    >
      {loading && !product ? (
        <ProductDetailSkeleton />
      ) : !product ? (
        <EmptyState
          icon={<WifiOff size={28} color={colors.warning} />}
          title="Product unavailable"
          subtitle={errorMsg || 'This product could not be loaded right now.'}
          actionLabel="Retry"
          onAction={loadDetail}
        />
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={loadDetail}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          >
            {/* Image Gallery */}
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={styles.gallery}
            >
              {(product.gallery.length > 0
                ? product.gallery
                : [product.image_url]
              ).map((uri, idx) => (
                <Image
                  key={idx}
                  source={{ uri }}
                  style={styles.galleryImage}
                />
              ))}
            </ScrollView>

            <View style={styles.content}>
              {/* Store Pill & Rating */}
              <View style={styles.topMetaRow}>
                <TouchableOpacity
                  onPress={() =>
                    navigation.navigate('StoreDetail', {
                      slug: product.store_slug || product.store?.slug,
                      storeId: product.store_id,
                    })
                  }
                  style={styles.storeChip}
                >
                  <StoreIcon size={13} color={colors.primary} />
                  <Text style={styles.storeChipText}>{product.store_name}</Text>
                </TouchableOpacity>
                <View style={styles.ratingBox}>
                  <Star size={13} color={colors.star} fill={colors.star} />
                  <Text style={styles.ratingText}>
                    {product.rating > 0
                      ? `${product.rating.toFixed(1)} (${product.reviews_count})`
                      : 'New'}
                  </Text>
                </View>
              </View>

              <Text style={styles.name}>{product.name}</Text>
              {Boolean(product.unit) && (
                <Text style={styles.unit}>{product.unit}</Text>
              )}

              <View style={styles.priceRow}>
                <Text style={styles.price}>{formatEuro(unitPrice)}</Text>
                {hasDiscount && (
                  <Text style={styles.oldPrice}>
                    {formatEuro(originalPrice)}
                  </Text>
                )}
              </View>

              {/* Variant Selector */}
              {product.variants.length > 0 && (
                <View style={styles.block}>
                  <Text style={styles.blockTitle}>Choose Option</Text>
                  <View style={styles.variantList}>
                    {product.variants.map((variant) => {
                      const active = selectedVariant?.id === variant.id;
                      const variantEffective =
                        variant.sale_price ?? variant.price;
                      const variantDiscount = variantEffective < variant.price;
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
                          <View style={styles.variantPriceRow}>
                            {variantDiscount && (
                              <Text style={styles.variantOldPrice}>
                                {formatEuro(variant.price)}
                              </Text>
                            )}
                            <Text style={styles.variantPrice}>
                              {formatEuro(variantEffective)}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Description */}
              {descriptionText.length > 0 && (
                <View style={styles.block}>
                  <Text style={styles.blockTitle}>About This Item</Text>
                  <Text style={styles.description}>{descriptionText}</Text>
                </View>
              )}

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
                        <Text style={styles.reviewDate}>
                          {rev.created_at_human || rev.created_at}
                        </Text>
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

              {/* Related Products */}
              {related.length > 0 && (
                <View style={styles.block}>
                  <Text style={styles.blockTitle}>You Might Also Like</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.relatedRow}
                  >
                    {related.map((item) => (
                      <AnimatedPressScale
                        key={item.id}
                        onPress={() =>
                          navigation.push('ProductDetail', {
                            slug: item.slug,
                            productId: item.id,
                          })
                        }
                        style={styles.relatedCardWrap}
                      >
                        <View style={styles.relatedCard}>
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
                        </View>
                      </AnimatedPressScale>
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

            <View ref={addCtaRef} collapsable={false} style={styles.addCtaWrap}>
              <Animated.View style={{ transform: [{ scale: ctaScale }] }}>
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
                      <Text
                        style={[styles.addCtaText, { color: colors.accent }]}
                      >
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
              </Animated.View>
            </View>
          </View>
        </>
      )}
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
    flex: 1,
    paddingRight: spacing.sm,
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
  variantPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  variantOldPrice: {
    fontSize: 12,
    color: colors.muted,
    textDecorationLine: 'line-through',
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
  relatedCardWrap: {
    width: 136,
  },
  relatedCard: {
    width: '100%',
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
  addCtaWrap: {
    flex: 1,
  },
  addCta: {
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
