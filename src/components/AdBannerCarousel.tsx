import React, { ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { ArrowRight, Clock, Store as StoreIcon, Tag } from 'lucide-react-native';
import { AdBanner } from '../types/models';
import { AnimatedPressScale } from './AnimatedPressScale';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';

const AUTOPLAY_MS = 5500;
const CARD_GAP = spacing.md;
const BANNER_ASPECT_RATIO = 1200 / 509;
const PROGRESS_ACTIVE_WIDTH = 36;

interface AdBannerCarouselProps {
  banners: AdBanner[];
  onPressBanner: (banner: AdBanner) => void;
}

function formatExpiryBadge(endDate?: string | null): string | null {
  if (!endDate) return null;
  const parts = endDate.split('-').map(Number);
  const target =
    parts.length === 3 && !parts.some(Number.isNaN)
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date(endDate);
  if (Number.isNaN(target.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);

  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diffDays < 0) return null;
  if (diffDays === 0) return 'Ends Today';
  if (diffDays === 1) return 'Ends Tomorrow';
  if (diffDays <= 7) return `${diffDays}d left`;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `Ends ${months[target.getMonth()]} ${target.getDate()}`;
}

export function AdBannerCarousel({
  banners,
  onPressBanner,
}: AdBannerCarouselProps) {
  const { width: screenWidth } = useWindowDimensions();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const total = banners.length;
  const hasMultiple = total > 1;
  const safeIndex = total > 0 ? activeIndex % total : 0;

  // Full container width for a single ad; 22px peek of the next card for 2+ ads
  const cardWidth = hasMultiple
    ? Math.max(260, screenWidth - spacing.lg * 2 - 22)
    : Math.max(260, screenWidth - spacing.lg * 2);
  const snapInterval = cardWidth + CARD_GAP;

  useEffect(() => {
    if (activeIndex >= total && total > 0) {
      setActiveIndex(0);
      scrollRef.current?.scrollTo({ x: 0, animated: false });
    }
  }, [activeIndex, total]);

  const scrollToIndex = useCallback(
    (index: number) => {
      if (total === 0) return;
      const clamped = ((index % total) + total) % total;
      setActiveIndex(clamped);
      scrollRef.current?.scrollTo({
        x: clamped * snapInterval,
        animated: true,
      });
    },
    [snapInterval, total]
  );

  // Synchronized auto-advance & story progress bar animation
  useEffect(() => {
    if (!hasMultiple || isDragging) {
      progressAnim.stopAnimation();
      return;
    }

    progressAnim.setValue(0);
    const anim = Animated.timing(progressAnim, {
      toValue: 1,
      duration: AUTOPLAY_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    });

    anim.start(({ finished }) => {
      if (finished) {
        scrollToIndex((safeIndex + 1) % total);
      }
    });

    return () => anim.stop();
  }, [hasMultiple, isDragging, progressAnim, safeIndex, scrollToIndex, total]);

  const handleScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const next = Math.round(offsetX / snapInterval);
      const clamped = Math.max(0, Math.min(total - 1, next));
      setActiveIndex(clamped);
      setIsDragging(false);
    },
    [snapInterval, total]
  );

  if (total === 0) return null;

  return (
    <View style={styles.root}>
      {/* Compact Section Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <View style={styles.accentBar} />
          <Text style={styles.sectionTitle}>Featured Spotlight</Text>
        </View>
        {hasMultiple && (
          <View style={styles.counterPill}>
            <Text style={styles.counterText}>
              {safeIndex + 1} / {total}
            </Text>
          </View>
        )}
      </View>

      {/* Stacked Editorial Spotlight Cards */}
      <ScrollView
        ref={scrollRef}
        horizontal
        scrollEnabled={hasMultiple}
        showsHorizontalScrollIndicator={false}
        snapToInterval={snapInterval}
        snapToAlignment="start"
        decelerationRate="fast"
        onScrollBeginDrag={() => setIsDragging(true)}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={(e) => {
          if (Math.abs(e.nativeEvent.velocity?.x ?? 0) < 0.05) {
            handleScrollEnd(e);
          }
        }}
        contentContainerStyle={styles.scrollContainer}
      >
        {banners.map((banner) => {
          const expiryLabel = formatExpiryBadge(banner.end_date);
          const description = (banner.description || banner.subtitle || '').trim();
          const showDescription =
            description.length > 0 &&
            description.toLowerCase() !== banner.title.trim().toLowerCase();

          const salePrice =
            typeof banner.product_sale_price === 'number' && banner.product_sale_price > 0
              ? banner.product_sale_price
              : null;
          const regularPrice =
            typeof banner.product_price === 'number' && banner.product_price > 0
              ? banner.product_price
              : null;
          const displayPrice = salePrice ?? regularPrice;
          const hasDiscount = Boolean(
            salePrice !== null && regularPrice !== null && salePrice < regularPrice
          );
          const savePct = hasDiscount
            ? Math.round((1 - (salePrice as number) / (regularPrice as number)) * 100)
            : 0;

          return (
            <AnimatedPressScale
              key={banner.id}
              onPress={() => onPressBanner(banner)}
              scaleTo={0.985}
              style={{ width: cardWidth }}
            >
              <View style={styles.card}>
                {/* Top: Full Uncropped 21:9 Banner Artwork */}
                <View style={styles.bannerStage}>
                  <Image
                    source={{ uri: banner.image_url }}
                    style={styles.bannerBlurBg}
                    resizeMode="cover"
                    blurRadius={20}
                  />
                  <View style={styles.bannerAmbientScrim} />
                  <Image
                    source={{ uri: banner.image_url }}
                    style={styles.bannerImage}
                    resizeMode="contain"
                  />

                  {expiryLabel && (
                    <View style={styles.expiryBadge}>
                      <Clock size={10} color={colors.accent} />
                      <Text style={styles.expiryText}>{expiryLabel}</Text>
                    </View>
                  )}
                </View>

                {/* Bottom: Clean White Editorial Deal Panel */}
                <View style={styles.body}>
                  {/* Offer Pill + Store Name */}
                  <View style={styles.metaRow}>
                    {Boolean(banner.offer_text) && (
                      <View style={styles.offerPill}>
                        <Tag size={10} color={colors.primary} />
                        <Text style={styles.offerPillText} numberOfLines={1}>
                          {banner.offer_text}
                        </Text>
                      </View>
                    )}

                    {Boolean(banner.store_name) && (
                      <View style={styles.storeRow}>
                        <StoreIcon size={11} color={colors.muted} />
                        <Text style={styles.storeName} numberOfLines={1}>
                          {banner.store_name}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Headline & Optional Description */}
                  <Text style={styles.title} numberOfLines={2}>
                    {banner.title}
                  </Text>
                  {showDescription && (
                    <Text style={styles.description} numberOfLines={2}>
                      {description}
                    </Text>
                  )}

                  {/* Footer: Price / Product Info + Order CTA */}
                  <View style={styles.footerRow}>
                    <View style={styles.priceBlock}>
                      {displayPrice !== null ? (
                        <View style={styles.priceRow}>
                          <Text style={styles.price}>{formatEuro(displayPrice)}</Text>
                          {hasDiscount && regularPrice !== null && (
                            <Text style={styles.originalPrice}>
                              {formatEuro(regularPrice)}
                            </Text>
                          )}
                          {savePct > 0 && (
                            <View style={styles.saveBadge}>
                              <Text style={styles.saveBadgeText}>-{savePct}%</Text>
                            </View>
                          )}
                        </View>
                      ) : (
                        <Text style={styles.productFallback} numberOfLines={1}>
                          {banner.product_name || 'Limited-time offer'}
                        </Text>
                      )}
                    </View>

                    <View style={styles.ctaButton}>
                      <Text style={styles.ctaText}>Order Deal</Text>
                      <ArrowRight size={13} color={colors.accent} />
                    </View>
                  </View>
                </View>
              </View>
            </AnimatedPressScale>
          );
        })}
      </ScrollView>

      {/* Story-Style Animated Progress Indicators (2+ Ads) */}
      {hasMultiple && (
        <View style={styles.indicatorRow}>
          {banners.map((banner, index) => {
            const isActive = index === safeIndex;
            return (
              <TouchableOpacity
                key={banner.id}
                activeOpacity={0.8}
                onPress={() => scrollToIndex(index)}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                style={[
                  styles.indicatorTrack,
                  isActive ? styles.indicatorTrackActive : styles.indicatorTrackIdle,
                ]}
              >
                {isActive && (
                  <Animated.View
                    style={[
                      styles.indicatorFill,
                      {
                        width: progressAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, PROGRESS_ACTIVE_WIDTH],
                        }),
                      },
                    ]}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  accentBar: {
    width: 4,
    height: 16,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.heading,
    letterSpacing: -0.2,
  },
  counterPill: {
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  counterText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.body,
  },
  scrollContainer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
    gap: CARD_GAP,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow.floating,
  },
  bannerStage: {
    width: '100%',
    aspectRatio: BANNER_ASPECT_RATIO,
    backgroundColor: colors.primaryDark,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerBlurBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.6,
    transform: [{ scale: 1.12 }],
  },
  bannerAmbientScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(10, 28, 18, 0.16)',
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  expiryBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(17, 24, 39, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  expiryText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: 0.2,
  },
  body: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceAlt,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: 6,
  },
  offerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    maxWidth: '62%',
  },
  offerPillText: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  storeName: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.body,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.heading,
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  description: {
    fontSize: 12,
    color: colors.body,
    lineHeight: 17,
    marginTop: 3,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceAlt,
  },
  priceBlock: {
    flex: 1,
    minWidth: 0,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 6,
  },
  price: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.primary,
  },
  originalPrice: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
    textDecorationLine: 'line-through',
  },
  saveBadge: {
    backgroundColor: colors.successSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  saveBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.success,
  },
  productFallback: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.body,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.md,
  },
  ctaText: {
    fontSize: 11,
    fontWeight: '900',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.sm,
  },
  indicatorTrack: {
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  indicatorTrackActive: {
    width: PROGRESS_ACTIVE_WIDTH,
  },
  indicatorTrackIdle: {
    width: 10,
  },
  indicatorFill: {
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
});
