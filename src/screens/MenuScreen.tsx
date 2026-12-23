import React, { useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Search, SlidersHorizontal, X } from 'lucide-react-native';
import { CATEGORIES, PRODUCTS, STORE_TYPES, STORES } from '../data/mockData';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { StoreTypeBar } from '../components/StoreTypeBar';
import { ProductCard } from '../components/ProductCard';
import { EmptyState } from '../components/EmptyState';
import { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type SortMode = 'latest' | 'price_asc' | 'price_desc';

export function MenuScreen() {
  const navigation = useNavigation<Nav>();
  const activeStoreTypeId = useAppStore((s) => s.activeStoreTypeId);
  const setActiveStoreTypeId = useAppStore((s) => s.setActiveStoreTypeId);
  const addToCart = useAppStore((s) => s.addToCart);

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedStoreId, setSelectedStoreId] = useState<number | null>(null);
  const [sort, setSort] = useState<SortMode>('latest');

  const typeStores = useMemo(() => {
    const list = STORES.filter((s) => s.type_id === activeStoreTypeId);
    return list.length > 0 ? list : STORES;
  }, [activeStoreTypeId]);

  const typeCategories = useMemo(() => {
    const ids = new Set(typeStores.map((s) => s.id));
    return CATEGORIES.filter((c) => ids.has(c.store_id));
  }, [typeStores]);

  const filteredProducts = useMemo(() => {
    const storeIds = new Set(typeStores.map((s) => s.id));
    const q = query.trim().toLowerCase();

    const list = PRODUCTS.filter((p) => {
      if (!q && !storeIds.has(p.store_id)) return false;
      if (selectedStoreId && p.store_id !== selectedStoreId) return false;
      if (selectedCategory && !p.category_names.includes(selectedCategory)) {
        return false;
      }
      if (q) {
        const matchProduct =
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.store_name.toLowerCase().includes(q) ||
          p.variants.some((v) => v.name.toLowerCase().includes(q));
        if (!matchProduct) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sort === 'price_asc') {
      sorted.sort((a, b) => (a.sale_price ?? a.price) - (b.sale_price ?? b.price));
    } else if (sort === 'price_desc') {
      sorted.sort((a, b) => (b.sale_price ?? b.price) - (a.sale_price ?? a.price));
    }
    return sorted;
  }, [typeStores, query, selectedCategory, selectedStoreId, sort]);

  return (
    <ScreenLayout title="Browse Menu" subtitle="Filter by category, store, or price">
      {/* Search Box */}
      <View style={styles.searchWrap}>
        <View style={styles.searchInputBox}>
          <Search size={17} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search dishes, grocery items, stores..."
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <X size={16} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <StoreTypeBar
              storeTypes={STORE_TYPES}
              activeId={activeStoreTypeId}
              onSelect={(id) => {
                setActiveStoreTypeId(id);
                setSelectedCategory(null);
                setSelectedStoreId(null);
              }}
            />

            {/* Category Chips */}
            {typeCategories.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}
              >
                <TouchableOpacity
                  onPress={() => setSelectedCategory(null)}
                  style={[
                    styles.chip,
                    selectedCategory === null && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedCategory === null && styles.chipTextActive,
                    ]}
                  >
                    All Categories
                  </Text>
                </TouchableOpacity>
                {typeCategories.map((cat) => {
                  const active = selectedCategory === cat.name;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() =>
                        setSelectedCategory(active ? null : cat.name)
                      }
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {/* Sort & Store Filter Bar */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sortRow}
            >
              <View style={styles.sortLabelWrap}>
                <SlidersHorizontal size={13} color={colors.body} />
                <Text style={styles.sortLabel}>Sort:</Text>
              </View>
              {(
                [
                  { id: 'latest', label: 'Latest' },
                  { id: 'price_asc', label: 'Price: Low → High' },
                  { id: 'price_desc', label: 'Price: High → Low' },
                ] as const
              ).map((opt) => {
                const active = sort === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    onPress={() => setSort(opt.id)}
                    style={[styles.sortChip, active && styles.sortChipActive]}
                  >
                    <Text
                      style={[
                        styles.sortChipText,
                        active && styles.sortChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.countLabel}>
              {filteredProducts.length} item
              {filteredProducts.length === 1 ? '' : 's'} found
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onPress={() =>
              navigation.navigate('ProductDetail', { productId: item.id })
            }
            onQuickAdd={() => addToCart(item)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon={<Search size={28} color={colors.primary} />}
            title="No matching items"
            subtitle="Try clearing your search or switching store categories."
            actionLabel="Reset Filters"
            onAction={() => {
              setQuery('');
              setSelectedCategory(null);
              setSelectedStoreId(null);
              setSort('latest');
            }}
          />
        }
      />
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.heading,
  },
  chipsRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.body,
  },
  chipTextActive: {
    color: colors.primary,
  },
  sortRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    alignItems: 'center',
  },
  sortLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: 2,
  },
  sortLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.body,
  },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
  },
  sortChipActive: {
    backgroundColor: colors.secondary,
  },
  sortChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.body,
  },
  sortChipTextActive: {
    color: colors.accent,
  },
  countLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  listContent: {
    paddingBottom: spacing.xxxl,
  },
  row: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.md,
  },
});
