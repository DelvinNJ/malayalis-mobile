import { apiClient } from './client';
import {
  HomeResponseData,
  ProductDetailData,
  ProductListResponse,
  SearchSuggestionsData,
  Store,
  StoreDetailData,
} from '../types/models';

export interface ProductQueryParams {
  store_type_id?: number;
  search?: string;
  categories?: string | string[];
  stores?: number | number[];
  min_price?: number;
  max_price?: number;
  sort?: 'latest' | 'price_asc' | 'price_desc';
  page?: number;
  per_page?: number;
}

export async function fetchHome(storeTypeId?: number): Promise<HomeResponseData> {
  const { data } = await apiClient.get<{ data: HomeResponseData }>('/home', {
    params: storeTypeId ? { store_type_id: storeTypeId } : undefined,
  });
  return data.data;
}

export async function fetchStores(params?: {
  store_type_id?: number;
  search?: string;
}): Promise<Store[]> {
  const { data } = await apiClient.get<{ data: Store[] }>('/stores', { params });
  return data.data;
}

export async function fetchStoreDetail(slug: string): Promise<StoreDetailData> {
  const { data } = await apiClient.get<{ data: StoreDetailData }>(
    `/stores/${encodeURIComponent(slug)}`
  );
  return data.data;
}

export async function fetchProducts(
  params?: ProductQueryParams
): Promise<ProductListResponse> {
  const normalizedParams: Record<string, string | number> = {};

  if (params?.store_type_id) {
    normalizedParams.store_type_id = params.store_type_id;
  }
  if (params?.search && params.search.trim().length > 0) {
    normalizedParams.search = params.search.trim();
  }
  if (params?.categories) {
    const joined = Array.isArray(params.categories)
      ? params.categories.join(',')
      : params.categories;
    if (joined.trim().length > 0) {
      normalizedParams.categories = joined;
    }
  }
  if (params?.stores) {
    const joined = Array.isArray(params.stores)
      ? params.stores.join(',')
      : String(params.stores);
    if (joined.trim().length > 0) {
      normalizedParams.stores = joined;
    }
  }
  if (params?.min_price !== undefined) {
    normalizedParams.min_price = params.min_price;
  }
  if (params?.max_price !== undefined) {
    normalizedParams.max_price = params.max_price;
  }
  if (params?.sort) {
    normalizedParams.sort = params.sort;
  }
  if (params?.page) {
    normalizedParams.page = params.page;
  }
  if (params?.per_page) {
    normalizedParams.per_page = params.per_page;
  }

  const { data } = await apiClient.get<ProductListResponse>('/products', {
    params: normalizedParams,
  });
  return data;
}

export async function fetchProductDetail(slug: string): Promise<ProductDetailData> {
  const { data } = await apiClient.get<{ data: ProductDetailData }>(
    `/products/${encodeURIComponent(slug)}`
  );
  return data.data;
}

export async function fetchSearchSuggestions(
  q: string,
  storeTypeId?: number
): Promise<SearchSuggestionsData> {
  const { data } = await apiClient.get<{ data: SearchSuggestionsData }>(
    '/search/suggestions',
    {
      params: {
        q,
        ...(storeTypeId ? { store_type_id: storeTypeId } : {}),
      },
    }
  );
  return data.data;
}
