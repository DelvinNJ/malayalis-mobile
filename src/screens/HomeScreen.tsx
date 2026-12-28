import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bell,
  Bike,
  ChevronDown,
  ChevronRight,
  MapPin,
  Search,
  Store as StoreIcon,
  WifiOff,
} from 'lucide-react-native';
import { fetchHome } from '../api/catalogApi';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { StoreTypeBar } from '../components/StoreTypeBar';
import { AdBannerCarousel } from '../components/AdBannerCarousel';
import { StoreCard } from '../components/StoreCard';
import { ProductCard } from '../components/ProductCard';
import { SectionHeader } from '../components/SectionHeader';
import { EmptyState } from '../components/EmptyState';
import { HomeSkeleton } from '../components/SkeletonLoader';
import { AnimatedPressScale } from '../components/AnimatedPressScale';
import { RootStackParamList } from '../navigation/types';
import { AdBanner, Product, Store } from '../types/models';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();

  const storeTypes = useAppStore((s) => s.storeTypes);
  const apiStatus = useAppStore((s) => s.apiStatus);
  const apiError = useAppStore((s) => s.apiError);
  const loadBootstrap = useAppStore((s) => s.loadBootstrap);
  const activeStoreTypeId = useAppStore((s) => s.activeStoreTypeId);
  const setActiveStoreTypeId = useAppStore((s) => s.setActiveStoreTypeId);
  const addresses = useAppStore((s) => s.addresses);
  const orders = useAppStore((s) => s.orders);
  const addToCart = useAppStore((s) => s.addToCart);

  const [stores, setStores] = useState<Store[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [ads, setAds] = useState<AdBanner[]>([]);
  const [homeLoading, setHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState<string | null>(null);
  const requestSeq = useRef(0);

  const loadHome = useCallback(async (storeTypeId: number | null) => {
    const seq = ++requestSeq.current;
    setHomeLoading(true);
    setHomeError(null);
    try {
      const data = await fetchHome(storeTypeId ?? undefined);
      if (seq !== requestSeq.current) return;
      setStores(data.top_stores);
      setProducts(data.top_products);
      setAds(data.ads);
    } catch (err: any) {
      if (seq !== requestSeq.current) return;
      setHomeError(
        err?.response?.data?.message ||
          'Unable to load storefront from server. Check your connection and try again.'
      );
    } finally {
      if (seq === requestSeq.current) {
        setHomeLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (apiStatus === 'connected' || activeStoreTypeId !== null) {
      loadHome(activeStoreTypeId);
    } else if (apiStatus === 'offline') {
      setHomeLoading(false);
    }
  }, [apiStatus, activeStoreTypeId, loadHome]);

  const handleRefresh = useCallback(async () => {
    await loadBootstrap();
    await loadHome(useAppStore.getState().activeStoreTypeId);
  }, [loadBootstrap, loadHome]);

  const primaryAddress =
    addresses.find((a) => a.is_primary) ?? addresses[0] ?? null;

  const activeOrder = orders.find((o) =>
    ['pending', 'processing', 'ready_for_pickup', 'picked_up'].includes(o.status)
  );

  // Subtle live indicator pulse when an active order is in progress
  const livePulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!activeOrder) {
      livePulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(livePulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(livePulse, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [activeOrder, livePulse]);

  // Smooth fade-in when storefront content appears
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const hasContent = stores.length > 0 || products.length > 0;
  useEffect(() => {
    if (!homeLoading && hasContent) {
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (homeLoading && !hasContent) {
      contentOpacity.setValue(0);
    }
  }, [homeLoading, hasContent, contentOpacity]);

  const productPairs = useMemo(() => {
    const pairs: Array<[Product, Product | null]> = [];
    for (let i = 0; i < products.length; i += 2) {
      pairs.push([products[i], products[i + 1] ?? null]);
    }
    return pairs;
  }, [products]);

  const isOffline = apiStatus === 'offline' || Boolean(homeError);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* Branded Emerald Header */}
      <View style={[styles.hero, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.heroTopRow}>
          <View style={styles.brandBlock}>
            <Text style={styles.brandLogo}>iUMAMi</Text>
            <Text style={styles.brandTag}>MALTA DELIVERY</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Addresses')}
            style={styles.locationPill}
          >
            <MapPin size={14} color={colors.accent} />
            <Text style={styles.locationText} numberOfLines={1}>
              {primaryAddress
                ? `${primaryAddress.type} • ${primaryAddress.city}`
                : 'Set Malta Address'}
            </Text>
            <ChevronDown size={14} color={colors.white} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Orders')}
            style={styles.bellBtn}
          >
            <Bell size={18} color={colors.white} />
            {activeOrder && (
              <>
                <Animated.View
                  style={[
                    styles.bellDotPulse,
                    {
                      opacity: livePulse.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.85, 0],
                      }),
                      transform: [
                        {
                          scale: livePulse.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 2.3],
                          }),
                        },
                      ],
                    },
                  ]}
                />
                <View style={styles.bellDot} />
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Search Trigger */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() =>
            navigation.navigate('MainTabs', {
              screen: 'MenuTab',
              params: { initialSearch: '', initialMode: 'products' },
            })
          }
          style={styles.searchBar}
        >
          <Search size={17} color={colors.muted} />
          <Text style={styles.searchPlaceholder}>
            Search dishes, groceries, or stores...
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={apiStatus === 'loading' || homeLoading}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Live Active Order Banner */}
        {activeOrder && (
          <AnimatedPressScale
            onPress={() =>
              navigation.navigate('OrderTracking', { orderId: activeOrder.id })
            }
            scaleTo={0.975}
            style={styles.liveOrderWrap}
          >
            <View style={styles.liveOrderCard}>
              <View style={styles.liveIconWrap}>
                <Bike size={18} color={colors.secondary} />
              </View>
              <View style={styles.liveOrderInfo}>
                <View style={styles.liveTitleRow}>
                  <View style={styles.liveDotWrap}>
                    <Animated.View
                      style={[
                        styles.liveDotHalo,
                        {
                          opacity: livePulse.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.75, 0],
                          }),
                          transform: [
                            {
                              scale: livePulse.interpolate({
                                inputRange: [0, 1],
                                outputRange: [1, 2.4],
                              }),
                            },
                          ],
                        },
                      ]}
                    />
                    <View style={styles.liveDotCore} />
                  </View>
                  <Text style={styles.liveOrderTitle}>
                    Live Order #{activeOrder.order_number}
                  </Text>
                </View>
                <Text style={styles.liveOrderSub} numberOfLines={1}>
                  {activeOrder.store_name} •{' '}
                  {activeOrder.status.replace(/_/g, ' ').toUpperCase()}
                  {activeOrder.estimated_delivery_time
                    ? ` (~${activeOrder.estimated_delivery_time}m)`
                    : ''}
                </Text>
              </View>
              <View style={styles.trackPill}>
                <Text style={styles.trackText}>Track</Text>
                <ChevronRight size={14} color={colors.white} />
              </View>
            </View>
          </AnimatedPressScale>
        )}

        {/* Store Type Selector */}
        <StoreTypeBar
          storeTypes={storeTypes}
          activeId={activeStoreTypeId}
          onSelect={setActiveStoreTypeId}
        />

        {isOffline && stores.length === 0 && products.length === 0 ? (
          <EmptyState
            icon={<WifiOff size={28} color={colors.warning} />}
            title="Cannot connect to iUMAMi server"
            subtitle={
              homeError ||
              apiError ||
              'Ensure the Laravel backend is running and try again.'
            }
            actionLabel="Retry Connection"
            onAction={handleRefresh}
          />
        ) : homeLoading && stores.length === 0 && products.length === 0 ? (
          <HomeSkeleton />
        ) : (
          <Animated.View style={{ opacity: contentOpacity }}>
            {/* Promotional Ads */}
            {ads.length > 0 && (
              <View style={styles.section}>
                <AdBannerCarousel
                  banners={ads}
                  onPressBanner={(banner) =>
                    navigation.navigate('ProductDetail', {
                      slug: banner.product_slug || undefined,
                      productId: banner.product_id,
                    })
                  }
                />
              </View>
            )}

            {/* Top Stores */}
            <View style={styles.section}>
              <SectionHeader
                title="Popular Stores in Malta"
                subtitle="Open kitchens & fresh grocery partners"
                actionLabel="View All"
                onPressAction={() =>
                  navigation.navigate('MainTabs', {
                    screen: 'MenuTab',
                    params: { initialMode: 'stores' },
                  })
                }
              />
              {stores.length === 0 ? (
                <EmptyState
                  icon={<StoreIcon size={24} color={colors.primary} />}
                  title="No open stores in this category"
                  subtitle="Switch store type above or pull down to refresh."
                />
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.storesScroll}
                >
                  {stores.map((store) => (
                    <StoreCard
                      key={store.id}
                      store={store}
                      onPress={() =>
                        navigation.navigate('StoreDetail', {
                          slug: store.slug,
                          storeId: store.id,
                        })
                      }
                    />
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Weekly Bestsellers Grid */}
            <View style={styles.section}>
              <SectionHeader
                title="Weekly Bestsellers"
                subtitle="Most ordered dishes & essentials"
                actionLabel="Browse Menu"
                onPressAction={() =>
                  navigation.navigate('MainTabs', {
                    screen: 'MenuTab',
                    params: { initialMode: 'products' },
                  })
                }
              />
              {productPairs.length === 0 ? (
                <EmptyState
                  icon={<Search size={24} color={colors.primary} />}
                  title="No products available"
                  subtitle="No active products were found in this category yet."
                />
              ) : (
                <View style={styles.gridWrap}>
                  {productPairs.map(([left, right], rowIndex) => (
                    <View key={rowIndex} style={styles.gridRow}>
                      <ProductCard
                        product={left}
                        onPress={() =>
                          navigation.navigate('ProductDetail', {
                            slug: left.slug,
                            productId: left.id,
                          })
                        }
                        onQuickAdd={() => addToCart(left)}
                      />
                      {right ? (
                        <ProductCard
                          product={right}
                          onPress={() =>
                            navigation.navigate('ProductDetail', {
                              slug: right.slug,
                              productId: right.id,
                            })
                          }
                          onQuickAdd={() => addToCart(right)}
                        />
                      ) : (
                        <View style={styles.gridSpacer} />
                      )}
                    </View>
                  ))}
                </View>
              )}
            </View>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hero: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  brandBlock: {
    marginRight: spacing.xs,
  },
  brandLogo: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.accent,
    letterSpacing: -0.5,
  },
  brandTag: {
    fontSize: 8,
    fontWeight: '800',
    color: 'rgba(254,243,3,0.78)',
    letterSpacing: 1.4,
  },
  locationPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  locationText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.white,
    maxWidth: 145,
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  bellDotPulse: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    ...shadow.card,
  },
  searchPlaceholder: {
    fontSize: 13,
    color: colors.muted,
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },
  liveOrderWrap: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  liveOrderCard: {
    backgroundColor: colors.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    ...shadow.floating,
  },
  liveIconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveOrderInfo: {
    flex: 1,
  },
  liveTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  liveDotWrap: {
    width: 10,
    height: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveDotHalo: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  liveDotCore: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  liveOrderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
  liveOrderSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.72)',
    marginTop: 2,
  },
  trackPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    gap: 2,
  },
  trackText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.white,
  },
  section: {
    marginTop: spacing.lg,
  },
  storesScroll: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xs,
  },
  gridWrap: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  gridSpacer: {
    flex: 1,
  },
});
