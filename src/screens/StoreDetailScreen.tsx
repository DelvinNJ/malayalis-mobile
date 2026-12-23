import React, { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Clock, MapPin, Phone, Star, Truck } from 'lucide-react-native';
import { PRODUCTS, STORES } from '../data/mockData';
import { useAppStore } from '../stores/useAppStore';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { ProductCard } from '../components/ProductCard';
import { RootStackParamList } from '../navigation/types';

type Route = RouteProp<RootStackParamList, 'StoreDetail'>;
type Nav = NativeStackNavigationProp<RootStackParamList>;

export function StoreDetailScreen() {
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const addToCart = useAppStore((s) => s.addToCart);

  const store = STORES.find((s) => s.id === route.params.storeId) ?? STORES[0];
  const storeProducts = useMemo(
    () => PRODUCTS.filter((p) => p.store_id === store.id),
    [store.id]
  );

  const categories = useMemo(() => {
    const names = new Set<string>();
    storeProducts.forEach((p) => p.category_names.forEach((c) => names.add(c)));
    return Array.from(names);
  }, [storeProducts]);

  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const visibleProducts = useMemo(() => {
    if (!activeCategory) return storeProducts;
    return storeProducts.filter((p) => p.category_names.includes(activeCategory));
  }, [storeProducts, activeCategory]);

  const pairs = useMemo(() => {
    const out: Array<[typeof visibleProducts[number], typeof visibleProducts[number] | null]> = [];
    for (let i = 0; i < visibleProducts.length; i += 2) {
      out.push([visibleProducts[i], visibleProducts[i + 1] ?? null]);
    }
    return out;
  }, [visibleProducts]);

  return (
    <ScreenLayout
      title={store.name}
      subtitle={`${store.address}, ${store.city}`}
      headerVariant="brand"
      onBack={() => navigation.goBack()}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.heroWrap}>
          <Image source={{ uri: store.image_url }} style={styles.heroImage} />
          <View style={styles.heroOverlay}>
            <View style={styles.badgeRow}>
              <View style={styles.ratingBadge}>
                <Star size={12} color={colors.star} fill={colors.star} />
                <Text style={styles.ratingText}>{store.rating.toFixed(1)}</Text>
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
              {store.address}, {store.city} (Delivers within {store.delivery_radius} km)
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Truck size={15} color={colors.primary} />
            <Text style={styles.infoText}>
              Shipping {formatEuro(store.shipping_charge)} • Free delivery over{' '}
              {formatEuro(store.min_order_value)}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Clock size={15} color={colors.primary} />
            <Text style={styles.infoText}>
              Estimated delivery: {store.eta_minutes} • Open today 09:00–22:30
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Phone size={15} color={colors.primary} />
            <Text style={styles.infoText}>{store.phone}</Text>
          </View>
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
                  <Text style={[styles.catText, active && styles.catTextActive]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Store Products Grid */}
        <View style={styles.grid}>
          {pairs.map(([left, right], idx) => (
            <View key={idx} style={styles.gridRow}>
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
                    navigation.navigate('ProductDetail', { productId: right.id })
                  }
                  onQuickAdd={() => addToCart(right)}
                />
              ) : (
                <View style={styles.spacer} />
              )}
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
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
