import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Search,
  SlidersHorizontal,
  Store as StoreIcon,
  Tag,
  WifiOff,
  X,
} from 'lucide-react-native';
import {
  fetchProducts,
  fetchSearchSuggestions,
  fetchStores,
} from '../api/catalogApi';
import { useAppStore } from '../stores/useAppStore';
import { colors, formatEuro, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { StoreTypeBar } from '../components/StoreTypeBar';
import { ProductCard } from '../components/ProductCard';
import { StoreCard } from '../components/StoreCard';
import { EmptyState } from '../components/EmptyState';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import {
  Category,
  Product,
  ProductListStoreOption,
  SearchSuggestionsData,
  Store,
} from '../types/models';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type MenuRoute = RouteProp<MainTabParamList, 'MenuTab'>;
type SortMode = 'latest' | 'price_asc' | 'price_desc';
type BrowseMode = 'products' | 'stores';

export function MenuScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<MenuRoute>();
  const storeTypes = useAppStore((s) => s.storeTypes);
  const activeStoreTypeId = useAppStore((s) => s.activeStoreTypeId);
  const setActiveStoreTypeId = useAppStore((s) => s.setActiveStoreTypeId);
  const addToCart = useAppStore((s) => s.addToCart);

  const [mode, setMode] = useState<BrowseMode>(
    route.params?.initialMode ?? 'products'
  );
  const [query, setQuery] = useState(route.params?.initialSearch ?? '');
  const [debouncedQuery, setDebouncedQuery] = useState(
    route.params?.initialSearch ?? ''
  );
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    route.params?.initialCategory ?? null
  );
  const [selectedStoreId, setSelectedStoreId] = useState<number | null>(
    route.params?.initialStoreId ?? null
  );
  const [sort, setSort] = useState<SortMode>('latest');

  // Products API state
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [storeOptions, setStoreOptions] = useState<ProductListStoreOption[]>(
    []
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);
  const productReqSeq = useRef(0);

  // Stores API state (GET /api/v1/stores)
  const [stores, setStores] = useState<Store[]>([]);
  const [loadingStores, setLoadingStores] = useState(false);
  const [storesError, setStoresError] = useState<string | null>(null);
  const storeReqSeq = useRef(0);

  // Autocomplete suggestions state
  const [searchFocused, setSearchFocused] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchSuggestionsData | null>(
    null
  );
  const suggestionSeq = useRef(0);

  useEffect(() => {
    if (route.params?.initialMode) {
      setMode(route.params.initialMode);
    }
    if (route.params?.initialStoreId !== undefined) {
      setSelectedStoreId(route.params.initialStoreId);
    }
    if (route.params?.initialCategory !== undefined) {
      setSelectedCategory(route.params.initialCategory);
    }
    if (route.params?.initialSearch !== undefined) {
      setQuery(route.params.initialSearch);
      setDebouncedQuery(route.params.initialSearch);
    }
  }, [
    route.params?.initialMode,
    route.params?.initialStoreId,
    route.params?.initialCategory,
    route.params?.initialSearch,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!searchFocused || trimmed.length < 2) {
      setSuggestions(null);
      setSuggestionsLoading(false);
      return;
    }

    const seq = ++suggestionSeq.current;
    setSuggestionsLoading(true);
    fetchSearchSuggestions(trimmed, activeStoreTypeId ?? undefined)
      .then((data) => {
        if (seq !== suggestionSeq.current) return;
        setSuggestions(data);
      })
      .catch(() => {
        if (seq !== suggestionSeq.current) return;
        setSuggestions(null);
      })
      .finally(() => {
        if (seq === suggestionSeq.current) {
          setSuggestionsLoading(false);
        }
      });
  }, [debouncedQuery, searchFocused, activeStoreTypeId]);

  const loadProducts = useCallback(
    async (page: number, append: boolean) => {
      const seq = ++productReqSeq.current;
      if (append) {
        setLoadingMore(true);
      } else {
        setLoadingProducts(true);
        setProductsError(null);
      }

      try {
        const res = await fetchProducts({
          store_type_id: activeStoreTypeId ?? undefined,
          search: debouncedQuery || undefined,
          categories: selectedCategory || undefined,
          stores: selectedStoreId || undefined,
          sort,
          page,
          per_page: 12,
        });

        if (seq !== productReqSeq.current) return;

        setProducts((prev) => (append ? [...prev, ...res.data] : res.data));
        setCategories(res.filters.categories);
        setStoreOptions(res.filters.stores);
        setCurrentPage(res.meta.current_page);
        setLastPage(res.meta.last_page);
        setTotalCount(res.meta.total);
      } catch (err: any) {
        if (seq !== productReqSeq.current) return;
        if (!append) {
          setProducts([]);
          setProductsError(
            err?.response?.data?.message ||
              'Unable to load menu items from server.'
          );
        }
      } finally {
        if (seq === productReqSeq.current) {
          setLoadingProducts(false);
          setLoadingMore(false);
        }
      }
    },
    [activeStoreTypeId, debouncedQuery, selectedCategory, selectedStoreId, sort]
  );

  const loadStores = useCallback(async () => {
    const seq = ++storeReqSeq.current;
    setLoadingStores(true);
    setStoresError(null);
    try {
      const list = await fetchStores({
        store_type_id: activeStoreTypeId ?? undefined,
        search: debouncedQuery || undefined,
      });
      if (seq !== storeReqSeq.current) return;
      setStores(list);
    } catch (err: any) {
      if (seq !== storeReqSeq.current) return;
      setStores([]);
      setStoresError(
        err?.response?.data?.message || 'Unable to load stores from server.'
      );
    } finally {
      if (seq === storeReqSeq.current) {
        setLoadingStores(false);
      }
    }
  }, [activeStoreTypeId, debouncedQuery]);

  useEffect(() => {
    if (mode === 'products') {
      loadProducts(1, false);
    } else {
      loadStores();
    }
  }, [mode, loadProducts, loadStores]);

  const uniqueCategoryNames = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    for (const cat of categories) {
      if (!seen.has(cat.name)) {
        seen.add(cat.name);
        names.push(cat.name);
      }
    }
    return names;
  }, [categories]);

  const hasSuggestions =
    suggestions !== null &&
    (suggestions.stores.length > 0 ||
      suggestions.products.length > 0 ||
      suggestions.variants.length > 0);

  const handleLoadMore = () => {
    if (loadingProducts || loadingMore || currentPage >= lastPage) {
      return;
    }
    loadProducts(currentPage + 1, true);
  };

  return (
    <ScreenLayout
      title={mode === 'stores' ? 'Malta Stores' : 'Browse Menu'}
      subtitle={
        mode === 'stores'
          ? 'Explore active kitchens & grocery stores'
          : 'Filter by category, store, or price'
      }
    >
      {/* Search Box + Products/Stores Switch */}
      <View style={styles.searchWrap}>
        <View style={styles.searchInputBox}>
          <Search size={17} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onFocus={() => setSearchFocused(true)}
            onSubmitEditing={() => setSearchFocused(false)}
            placeholder={
              mode === 'stores'
                ? 'Search stores or localities...'
                : 'Search dishes, grocery items, stores...'
            }
            placeholderTextColor={colors.muted}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {suggestionsLoading && (
            <ActivityIndicator size="small" color={colors.primary} />
          )}
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setQuery('');
                setDebouncedQuery('');
                setSuggestions(null);
              }}
            >
              <X size={16} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.modeSwitch}>
          <TouchableOpacity
            onPress={() => setMode('products')}
            style={[
              styles.modeBtn,
              mode === 'products' && styles.modeBtnActive,
            ]}
          >
            <Text
              style={[
                styles.modeBtnText,
                mode === 'products' && styles.modeBtnTextActive,
              ]}
            >
              Products
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMode('stores')}
            style={[styles.modeBtn, mode === 'stores' && styles.modeBtnActive]}
          >
            <Text
              style={[
                styles.modeBtnText,
                mode === 'stores' && styles.modeBtnTextActive,
              ]}
            >
              Stores
            </Text>
          </TouchableOpacity>
        </View>

        {/* Live Autocomplete Suggestions Dropdown */}
        {searchFocused && hasSuggestions && suggestions && (
          <View style={styles.suggestionBox}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={styles.suggestionScroll}
            >
              {suggestions.stores.length > 0 && (
                <View style={styles.suggestionGroup}>
                  <Text style={styles.suggestionHeading}>STORES</Text>
                  {suggestions.stores.map((s) => (
                    <TouchableOpacity
                      key={`st-${s.id}`}
                      onPress={() => {
                        setSearchFocused(false);
                        navigation.navigate('StoreDetail', {
                          slug: s.slug,
                          storeId: s.id,
                        });
                      }}
                      style={styles.suggestionItem}
                    >
                      <Image
                        source={{ uri: s.image_url }}
                        style={styles.suggestionThumb}
                      />
                      <View style={styles.suggestionMeta}>
                        <Text style={styles.suggestionTitle} numberOfLines={1}>
                          {s.name}
                        </Text>
                        <Text style={styles.suggestionSub} numberOfLines={1}>
                          {s.city || 'Malta'}
                        </Text>
                      </View>
                      <StoreIcon size={14} color={colors.primary} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {suggestions.products.length > 0 && (
                <View style={styles.suggestionGroup}>
                  <Text style={styles.suggestionHeading}>PRODUCTS</Text>
                  {suggestions.products.map((p) => (
                    <TouchableOpacity
                      key={`pr-${p.id}`}
                      onPress={() => {
                        setSearchFocused(false);
                        navigation.navigate('ProductDetail', {
                          slug: p.slug,
                          productId: p.id,
                        });
                      }}
                      style={styles.suggestionItem}
                    >
                      <Image
                        source={{ uri: p.image_url }}
                        style={styles.suggestionThumb}
                      />
                      <View style={styles.suggestionMeta}>
                        <Text style={styles.suggestionTitle} numberOfLines={1}>
                          {p.name}
                        </Text>
                        <Text style={styles.suggestionSub} numberOfLines={1}>
                          {p.store_name}
                        </Text>
                      </View>
                      <Text style={styles.suggestionPrice}>
                        {formatEuro(p.effective_price)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {suggestions.variants.length > 0 && (
                <View style={styles.suggestionGroup}>
                  <Text style={styles.suggestionHeading}>OPTIONS</Text>
                  {suggestions.variants.map((v) => (
                    <TouchableOpacity
                      key={`va-${v.id}`}
                      onPress={() => {
                        setSearchFocused(false);
                        navigation.navigate('ProductDetail', {
                          slug: v.product_slug,
                          productId: v.product_id,
                          initialVariantId: v.id,
                        });
                      }}
                      style={styles.suggestionItem}
                    >
                      <Image
                        source={{ uri: v.image_url }}
                        style={styles.suggestionThumb}
                      />
                      <View style={styles.suggestionMeta}>
                        <Text style={styles.suggestionTitle} numberOfLines={1}>
                          {v.product_name} — {v.name}
                        </Text>
                        <Text style={styles.suggestionSub} numberOfLines={1}>
                          {v.store_name}
                        </Text>
                      </View>
                      <View style={styles.variantPriceCol}>
                        <Tag size={11} color={colors.primary} />
                        <Text style={styles.suggestionPrice}>
                          {formatEuro(v.effective_price)}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        )}
      </View>

      {mode === 'stores' ? (
        <FlatList
          key="stores-list"
          data={stores}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.storesListContent}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={loadingStores}
              onRefresh={loadStores}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            <View>
              <StoreTypeBar
                storeTypes={storeTypes}
                activeId={activeStoreTypeId}
                onSelect={setActiveStoreTypeId}
              />
              <Text style={styles.storesCountLabel}>
                {stores.length} open store{stores.length === 1 ? '' : 's'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.storeCardWrap}>
              <StoreCard
                store={item}
                compact={false}
                onPress={() =>
                  navigation.navigate('StoreDetail', {
                    slug: item.slug,
                    storeId: item.id,
                  })
                }
              />
            </View>
          )}
          ListEmptyComponent={
            loadingStores ? (
              <View style={styles.emptyLoader}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.footerLoaderText}>Loading stores...</Text>
              </View>
            ) : storesError ? (
              <EmptyState
                icon={<WifiOff size={28} color={colors.warning} />}
                title="Could not load stores"
                subtitle={storesError}
                actionLabel="Retry"
                onAction={loadStores}
              />
            ) : (
              <EmptyState
                icon={<StoreIcon size={28} color={colors.primary} />}
                title="No matching stores"
                subtitle="Try clearing your search or switching store types."
                actionLabel="Clear Search"
                onAction={() => {
                  setQuery('');
                  setDebouncedQuery('');
                }}
              />
            )
          }
        />
      ) : (
        <FlatList
          key="products-grid"
          data={products}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={loadingProducts && products.length > 0}
              onRefresh={() => loadProducts(1, false)}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            <View>
              <StoreTypeBar
                storeTypes={storeTypes}
                activeId={activeStoreTypeId}
                onSelect={(id) => {
                  setActiveStoreTypeId(id);
                  setSelectedCategory(null);
                  setSelectedStoreId(null);
                }}
              />

              {/* Category Chips */}
              {uniqueCategoryNames.length > 0 && (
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
                  {uniqueCategoryNames.map((catName) => {
                    const active = selectedCategory === catName;
                    return (
                      <TouchableOpacity
                        key={catName}
                        onPress={() =>
                          setSelectedCategory(active ? null : catName)
                        }
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {catName}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              {/* Store Filter Chips */}
              {storeOptions.length > 1 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsRow}
                >
                  <TouchableOpacity
                    onPress={() => setSelectedStoreId(null)}
                    style={[
                      styles.storeFilterChip,
                      selectedStoreId === null && styles.storeFilterChipActive,
                    ]}
                  >
                    <StoreIcon
                      size={12}
                      color={
                        selectedStoreId === null ? colors.white : colors.body
                      }
                    />
                    <Text
                      style={[
                        styles.storeFilterText,
                        selectedStoreId === null &&
                          styles.storeFilterTextActive,
                      ]}
                    >
                      All Stores
                    </Text>
                  </TouchableOpacity>
                  {storeOptions.map((st) => {
                    const active = selectedStoreId === st.id;
                    return (
                      <TouchableOpacity
                        key={st.id}
                        onPress={() =>
                          setSelectedStoreId(active ? null : st.id)
                        }
                        style={[
                          styles.storeFilterChip,
                          active && styles.storeFilterChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.storeFilterText,
                            active && styles.storeFilterTextActive,
                          ]}
                        >
                          {st.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              {/* Sort Bar */}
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

              <View style={styles.countRow}>
                <Text style={styles.countLabel}>
                  {totalCount} item{totalCount === 1 ? '' : 's'} found
                </Text>
                {loadingProducts && (
                  <ActivityIndicator size="small" color={colors.primary} />
                )}
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() =>
                navigation.navigate('ProductDetail', {
                  slug: item.slug,
                  productId: item.id,
                })
              }
              onQuickAdd={() => addToCart(item)}
            />
          )}
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.footerLoaderText}>
                  Loading more items...
                </Text>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            loadingProducts ? (
              <View style={styles.emptyLoader}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.footerLoaderText}>
                  Loading menu items...
                </Text>
              </View>
            ) : productsError ? (
              <EmptyState
                icon={<WifiOff size={28} color={colors.warning} />}
                title="Could not load menu"
                subtitle={productsError}
                actionLabel="Retry"
                onAction={() => loadProducts(1, false)}
              />
            ) : (
              <EmptyState
                icon={<Search size={28} color={colors.primary} />}
                title="No matching items"
                subtitle="Try clearing your search or switching store categories."
                actionLabel="Reset Filters"
                onAction={() => {
                  setQuery('');
                  setDebouncedQuery('');
                  setSelectedCategory(null);
                  setSelectedStoreId(null);
                  setSort('latest');
                }}
              />
            )
          }
        />
      )}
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
    gap: spacing.sm,
    zIndex: 10,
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
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 3,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: colors.primary,
  },
  modeBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.body,
  },
  modeBtnTextActive: {
    color: colors.white,
  },
  suggestionBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: 280,
    ...shadow.floating,
  },
  suggestionScroll: {
    paddingVertical: spacing.xs,
  },
  suggestionGroup: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  suggestionHeading: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.muted,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceAlt,
  },
  suggestionThumb: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
  },
  suggestionMeta: {
    flex: 1,
  },
  suggestionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  suggestionSub: {
    fontSize: 11,
    color: colors.muted,
  },
  suggestionPrice: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  variantPriceCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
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
  storeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  storeFilterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  storeFilterText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.body,
  },
  storeFilterTextActive: {
    color: colors.white,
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
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  countLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
  },
  storesListContent: {
    paddingBottom: spacing.xxxl,
  },
  storesCountLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  storeCardWrap: {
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
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  emptyLoader: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxxl,
  },
  footerLoaderText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
  },
});
