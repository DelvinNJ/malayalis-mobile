import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Clock, MapPin, Phone, Star, Truck, WifiOff } from 'lucide-react-native';
import { fetchStoreDetail } from '../api/catalogApi';
import { useAppStore } from '../stores/useAppStore';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { ProductCard } from '../components/ProductCard';
import { EmptyState } from '../components/EmptyState';
import { RootStackParamList } from '../navigation/types';
import { Category, Product, Store, StoreOpeningHour } from '../types/models';

type Route = RouteProp<RootStackParamList, 'StoreDetail'>;
type Nav = NativeStackNavigationProp<RootStackParamList>;

const DAY_KEYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

function getTodayHoursText(
  openingHours: Store['opening_hours']
): string | null {
  if (!openingHours || Array.isArray(openingHours)) {
    return null;
  }

  const todayKey = DAY_KEYS[new Date().getDay()];
  const entry: StoreOpeningHour | undefined =
    openingHours[todayKey] ??
    openingHours[todayKey.charAt(0).toUpperCase() + todayKey.slice(1)] ??
    openingHours[todayKey.slice(0, 3)];

  if (!entry) return null;
  if (entry.is_closed || entry.closed) return 'Closed today';
  if (entry.open && entry.close) return `Open today ${entry.open}–${entry.close}`;
  return null;
}

export function StoreDetailScreen() {
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const addToCart = useAppStore((s) => s.addToCart);

  const [store, setStore] = useState<Store | null>(null);
  const [storeCategories, setStoreCategories] = useState<Category[]>([]);
  const [storeProducts, setStoreProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!route.params.slug) {
      setErrorMsg('Store slug was not provided.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchStoreDetail(route.params.slug);
      setStore(data.store);
      setStoreCategories(data.categories);
      setStoreProducts(data.products);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message || 'Unable to load store details.'
      );
    } finally {
      setLoading(false);
    }
  }, [route.params.slug]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const categories = useMemo(() => {
    if (storeCategories.length > 0) {
      return storeCategories.map((c) => c.name);
    }
    const names = new Set<string>();
    storeProducts.forEach((p) => p.category_names.forEach((c) => names.add(c)));
    return Array.from(names);
  }, [storeCategories, storeProducts]);

  const visibleProducts = useMemo(() => {
    if (!activeCategory) return storeProducts;
    return storeProducts.filter((p) =>
      p.category_names.includes(activeCategory)
    );
  }, [storeProducts, activeCategory]);

  const pairs = useMemo(() => {
    const out: Array<[Product, Product | null]> = [];
    for (let i = 0; i < visibleProducts.length; i += 2) {
      out.push([visibleProducts[i], visibleProducts[i + 1] ?? null]);
    }
    return out;
  }, [visibleProducts]);

  const subtitleParts = store
    ? [store.address, store.city].filter(Boolean)
    : [];
  const todayHours = store ? getTodayHoursText(store.opening_hours) : null;

  return (
    <ScreenLayout
      title={store?.name || 'Store'}
      subtitle={subtitleParts.length > 0 ? subtitleParts.join(', ') : undefined}
      headerVariant="brand"
      onBack={() => navigation.goBack()}
    >
      {loading && !store ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loaderText}>Loading store menu...</Text>
        </View>
      ) : !store ? (
        <EmptyState
          icon={<WifiOff size={28} color={colors.warning} />}
          title="Store unavailable"
          subtitle={errorMsg || 'This store could not be loaded right now.'}
          actionLabel="Retry"
          onAction={loadDetail}
        />
      ) : (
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
          <View style={styles.heroWrap}>
            <Image source={{ uri: store.image_url }} style={styles.heroImage} />
            <View style={styles.heroOverlay}>
              <View style={styles.badgeRow}>
                <View style={styles.ratingBadge}>
                  <Star size={12} color={colors.star} fill={colors.star} />
                  <Text style={styles.ratingText}>
                    {store.rating > 0 ? store.rating.toFixed(1) : 'New'}
                  </Text>
                </View>
                <View style={styles.openBadge}>
                  <Text style={styles.openText}>
                    {store.status ? 'OPEN NOW' : 'CURRENTLY OFFLINE'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Store Info Card */}
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <MapPin size={15} color={colors.primary} />
              <Text style={styles.infoText}>
                {subtitleParts.length > 0 ? subtitleParts.join(', ') : 'Malta'}
                {store.delivery_radius > 0
                  ? ` (Delivers within ${store.delivery_radius} km)`
                  : ''}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Truck size={15} color={colors.primary} />
              <Text style={styles.infoText}>
                Shipping {formatEuro(store.shipping_charge)}
                {store.min_order_value > 0
                  ? ` • Free delivery over ${formatEuro(store.min_order_value)}`
                  : ''}
              </Text>
            </View>
            {Boolean(todayHours) && (
              <View style={styles.infoRow}>
                <Clock size={15} color={colors.primary} />
                <Text style={styles.infoText}>{todayHours}</Text>
              </View>
            )}
            {Boolean(store.phone) && (
              <View style={styles.infoRow}>
                <Phone size={15} color={colors.primary} />
                <Text style={styles.infoText}>{store.phone}</Text>
              </View>
            )}
          </View>

          {/* Category Filter */}
          {categories.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catRow}
            >
              <TouchableOpacity
                onPress={() => setActiveCategory(null)}
                style={[styles.catChip, !activeCategory && styles.catChipActive]}
              >
                <Text
                  style={[
                    styles.catText,
                    !activeCategory && styles.catTextActive,
                  ]}
                >
                  All ({storeProducts.length})
                </Text>
              </TouchableOpacity>
              {categories.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setActiveCategory(active ? null : cat)}
                    style={[styles.catChip, active && styles.catChipActive]}
                  >
                    <Text
                      style={[styles.catText, active && styles.catTextActive]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Store Products Grid */}
          {pairs.length === 0 ? (
            <EmptyState
              icon={<MapPin size={26} color={colors.primary} />}
              title="No products in this category"
              subtitle="Try selecting 'All' to view every active item from this store."
            />
          ) : (
            <View style={styles.grid}>
              {pairs.map(([left, right], idx) => (
                <View key={idx} style={styles.gridRow}>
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
                    <View style={styles.spacer} />
                  )}
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  loaderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loaderText: {
    fontSize: 13,
    color: colors.muted,
    fontWeight: '600',
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },
  heroWrap: {
    height: 175,
    backgroundColor: colors.secondary,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.22)',
    justifyContent: 'flex-end',
    padding: spacing.lg,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.white,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.heading,
  },
  openBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  openText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.white,
  },
  infoCard: {
    margin: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoText: {
    fontSize: 13,
    color: colors.body,
    flex: 1,
  },
  catRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.body,
  },
  catTextActive: {
    color: colors.white,
  },
  grid: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  spacer: {
    flex: 1,
  },
});
