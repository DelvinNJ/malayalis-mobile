import React, { useMemo } from 'react';
import {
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
} from 'lucide-react-native';
import { AD_BANNERS, PRODUCTS, STORE_TYPES, STORES } from '../data/mockData';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { StoreTypeBar } from '../components/StoreTypeBar';
import { AdBannerCarousel } from '../components/AdBannerCarousel';
import { StoreCard } from '../components/StoreCard';
import { ProductCard } from '../components/ProductCard';
import { SectionHeader } from '../components/SectionHeader';
import { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();

  const activeStoreTypeId = useAppStore((s) => s.activeStoreTypeId);
  const setActiveStoreTypeId = useAppStore((s) => s.setActiveStoreTypeId);
  const addresses = useAppStore((s) => s.addresses);
  const orders = useAppStore((s) => s.orders);
  const addToCart = useAppStore((s) => s.addToCart);

  const primaryAddress =
    addresses.find((a) => a.is_primary) ?? addresses[0] ?? null;

  const activeOrder = orders.find((o) =>
    ['pending', 'processing', 'ready_for_pickup', 'picked_up'].includes(o.status)
  );

  const filteredStores = useMemo(() => {
    const exact = STORES.filter((s) => s.type_id === activeStoreTypeId);
    return exact.length > 0 ? exact : STORES;
  }, [activeStoreTypeId]);

  const filteredProducts = useMemo(() => {
    const storeIds = new Set(filteredStores.map((s) => s.id));
    const list = PRODUCTS.filter((p) => storeIds.has(p.store_id));
    return list.length > 0 ? list : PRODUCTS;
  }, [filteredStores]);

  const productPairs = useMemo(() => {
    const pairs: Array<[typeof filteredProducts[number], typeof filteredProducts[number] | null]> = [];
    for (let i = 0; i < filteredProducts.length; i += 2) {
      pairs.push([filteredProducts[i], filteredProducts[i + 1] ?? null]);
    }
    return pairs;
  }, [filteredProducts]);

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
              {primaryAddress ? `${primaryAddress.type} • ${primaryAddress.city}` : 'Set Malta Address'}
            </Text>
            <ChevronDown size={14} color={colors.white} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Orders')}
            style={styles.bellBtn}
          >
            <Bell size={18} color={colors.white} />
            {activeOrder && <View style={styles.bellDot} />}
          </TouchableOpacity>
        </View>

        {/* Search Trigger */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() =>
            navigation.navigate('MainTabs', {
              screen: 'MenuTab',
              params: { initialSearch: '' },
            })
          }
          style={styles.searchBar}
        >
          <Search size={17} color={colors.muted} />
          <Text style={styles.searchPlaceholder}>
            Search biryani, dosa, matta rice, or stores...
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Live Active Order Banner */}
        {activeOrder && (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() =>
              navigation.navigate('OrderTracking', { orderId: activeOrder.id })
            }
            style={styles.liveOrderCard}
          >
            <View style={styles.liveIconWrap}>
              <Bike size={18} color={colors.secondary} />
            </View>
            <View style={styles.liveOrderInfo}>
              <Text style={styles.liveOrderTitle}>
                Live Order #{activeOrder.order_number}
              </Text>
              <Text style={styles.liveOrderSub} numberOfLines={1}>
                {activeOrder.store_name} • {activeOrder.status.replace(/_/g, ' ').toUpperCase()}
                {activeOrder.estimated_delivery_time
                  ? ` (~${activeOrder.estimated_delivery_time}m)`
                  : ''}
              </Text>
            </View>
            <View style={styles.trackPill}>
              <Text style={styles.trackText}>Track</Text>
              <ChevronRight size={14} color={colors.white} />
            </View>
          </TouchableOpacity>
        )}

        {/* Store Type Selector */}
        <StoreTypeBar
          storeTypes={STORE_TYPES}
          activeId={activeStoreTypeId}
          onSelect={setActiveStoreTypeId}
        />

        {/* Promotional Ads */}
        <View style={styles.section}>
          <AdBannerCarousel
            banners={AD_BANNERS}
            onPressBanner={(banner) =>
              navigation.navigate('ProductDetail', {
                productId: banner.product_id,
              })
            }
          />
        </View>

        {/* Top Stores */}
        <View style={styles.section}>
          <SectionHeader
            title="Popular Stores in Malta"
            subtitle="Open kitchens & fresh grocery partners"
            actionLabel="View All"
            onPressAction={() =>
              navigation.navigate('MainTabs', { screen: 'MenuTab' })
            }
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storesScroll}
          >
            {filteredStores.map((store) => (
              <StoreCard
                key={store.id}
                store={store}
                onPress={() =>
                  navigation.navigate('StoreDetail', { storeId: store.id })
                }
              />
            ))}
          </ScrollView>
        </View>

        {/* Weekly Bestsellers Grid */}
        <View style={styles.section}>
          <SectionHeader
            title="Weekly Bestsellers"
            subtitle="Most ordered dishes & essentials"
            actionLabel="Browse Menu"
            onPressAction={() =>
              navigation.navigate('MainTabs', { screen: 'MenuTab' })
            }
          />
          <View style={styles.gridWrap}>
            {productPairs.map(([left, right], rowIndex) => (
              <View key={rowIndex} style={styles.gridRow}>
                <ProductCard
                  product={left}
                  onPress={() =>
                    navigation.navigate('ProductDetail', { productId: left.id })
                  }
                  onQuickAdd={() => addToCart(left)}
                />
                {right ? (
                  <ProductCard
                    product={right}
                    onPress={() =>
                      navigation.navigate('ProductDetail', {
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
        </View>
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
  liveOrderCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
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
