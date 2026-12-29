export interface StoreType {
  id: number;
  name: string;
  tagline?: string;
  image_url?: string | null;
  stores_count?: number | null;
  icon?: 'utensils' | 'shopping-basket' | 'croissant' | 'sparkles';
}

export interface SupportContact {
  primary_phone: string | null;
  secondary_phone: string | null;
  primary_email: string | null;
  secondary_email: string | null;
}

export interface HealthResponse {
  status: string;
  app: string;
  api_version: string;
  maintenance: boolean;
  currency: { code: string; symbol: string };
  timezone: string;
  server_time: string;
}

export interface RealtimeConfig {
  driver: string;
  key: string | null;
  host: string;
  port: number;
  scheme: string;
}

export interface BootstrapResponse {
  data: {
    app_name: string;
    currency: { code: string; symbol: string };
    timezone: string;
    default_store_type_id: number | null;
    store_types: StoreType[];
    contact: SupportContact;
    realtime?: RealtimeConfig;
  };
}

export interface StoreOpeningHour {
  open?: string;
  close?: string;
  is_closed?: boolean;
  closed?: boolean;
}

export interface Store {
  id: number;
  name: string;
  slug: string;
  type_id: number;
  type_name?: string | null;
  image_url: string;
  phone: string;
  address: string;
  city: string;
  street?: string;
  zipcode?: string;
  country?: string;
  latitude: number | null;
  longitude: number | null;
  delivery_radius: number;
  shipping_charge: number;
  min_order_value: number;
  status: boolean;
  is_primary: boolean;
  rating: number;
  reviews_count?: number;
  orders_count?: number | null;
  products_count?: number | null;
  eta_minutes?: string;
  opening_hours: Record<string, StoreOpeningHour> | StoreOpeningHour[];
}

export interface Category {
  id: number;
  store_id: number;
  name: string;
  slug: string;
  image_url?: string | null;
  is_featured?: boolean;
  is_menu?: boolean;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  name: string;
  price: number;
  sale_price: number | null;
  effective_price?: number;
  unit?: string;
  sku?: string | null;
  image_url?: string | null;
  is_active: boolean;
}

export interface ProductReview {
  id: number;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
  created_at_human?: string;
}

export interface Product {
  id: number;
  store_id: number;
  store_name: string;
  store_slug?: string;
  name: string;
  slug: string;
  description: string;
  plain_description?: string;
  price: number;
  sale_price: number | null;
  effective_price?: number;
  unit: string;
  sku?: string | null;
  type: 'food' | 'grocery';
  image_url: string;
  gallery: string[];
  category_names: string[];
  is_active: boolean;
  rating: number;
  reviews_count: number;
  orders_count?: number | null;
  variants: ProductVariant[];
  reviews: ProductReview[];
  store?: Store;
}

export interface AdBanner {
  id: number;
  store_id: number;
  store_name?: string;
  store_slug?: string;
  product_id: number;
  product_name?: string;
  product_slug: string;
  product_price?: number | null;
  product_sale_price?: number | null;
  title: string;
  subtitle?: string;
  description?: string;
  offer_text: string;
  image_url: string;
  bg_color?: string;
  start_date?: string | null;
  end_date?: string | null;
}

export interface HomeResponseData {
  store_type_id: number | null;
  top_stores: Store[];
  top_products: Product[];
  ads: AdBanner[];
}

export interface StoreDetailData {
  store: Store;
  categories: Category[];
  products: Product[];
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface ProductListStoreOption {
  id: number;
  name: string;
  slug: string;
  type_id: number;
}

export interface ProductListResponse {
  data: Product[];
  meta: PaginationMeta;
  filters: {
    categories: Category[];
    stores: ProductListStoreOption[];
  };
}

export interface ProductDetailData {
  product: Product;
  related_products: Product[];
}

export interface SearchSuggestionStore {
  id: number;
  name: string;
  slug: string;
  city: string;
  image_url: string;
}

export interface SearchSuggestionProduct {
  id: number;
  name: string;
  slug: string;
  price: number;
  sale_price: number | null;
  effective_price: number;
  store_name: string;
  store_slug: string;
  image_url: string;
}

export interface SearchSuggestionVariant {
  id: number;
  product_id: number;
  name: string;
  price: number;
  sale_price: number | null;
  effective_price: number;
  product_name: string;
  product_slug: string;
  store_name: string;
  image_url: string;
}

export interface SearchSuggestionsData {
  stores: SearchSuggestionStore[];
  products: SearchSuggestionProduct[];
  variants: SearchSuggestionVariant[];
}

export interface CartItem {
  id: string;
  serverCartId?: number;
  product: Product;
  variant: ProductVariant | null;
  quantity: number;
}

export interface ApiCartItem {
  id: number;
  product_id: number;
  store_id: number;
  variant_id: number | null;
  quantity: number;
  unit_price: number;
  line_total: number;
  product: Product;
  variant: ProductVariant | null;
}

export interface CartResponseData {
  store: Store | null;
  items: ApiCartItem[];
  items_count: number;
  subtotal: number;
  estimated_shipping: number;
  free_delivery_threshold: number;
  remaining_for_free_delivery: number;
  estimated_total: number;
}

export interface CouponValidationResponse {
  valid: boolean;
  message: string;
  coupon?: {
    id: number;
    code: string;
    description: string;
    discount_type: 'fixed' | 'percentage';
    discount_value: number;
    min_order_amount: number;
    max_discount_amount: number | null;
    discount: number;
  };
}

export interface CheckoutPreviewData {
  can_checkout: boolean;
  errors: string[];
  store: Store;
  delivery_type: 'delivery' | 'pickup';
  distance_km: number | null;
  delivery_radius_km: number;
  within_delivery_radius: boolean;
  subtotal: number;
  shipping: number;
  discount_amount: number;
  total: number;
  applied_coupon: CouponValidationResponse['coupon'] | null;
  items: ApiCartItem[];
}

export interface OrderListResponse {
  data: Order[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface UserAddress {
  id: number;
  type: 'Home' | 'Work' | 'Other';
  address_line_1: string;
  address_line_2?: string;
  city: string;
  postal_code?: string;
  phone: string;
  latitude: number;
  longitude: number;
  is_primary: boolean;
}

export interface Coupon {
  id: number;
  code: string;
  description: string;
  discount_type: 'fixed' | 'percentage';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  valid_until: string;
  target_type: 'all' | 'new_customer' | 'specific_customers';
}

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'ready_for_pickup'
  | 'picked_up'
  | 'delivered'
  | 'cancelled';

export interface OrderItemSummary {
  id: number;
  product_id: number;
  product_name: string;
  variant_name?: string | null;
  quantity: number;
  price: number;
  reviewed?: boolean;
}

export interface Order {
  id: number;
  order_number: string;
  store_id: number;
  store_name: string;
  store_address: string;
  delivery_type: 'delivery' | 'pickup';
  payment_method: 'COD';
  status: OrderStatus;
  delivery_status?: string | null;
  subtotal: number;
  shipping: number;
  discount_amount: number;
  total: number;
  order_notes: string;
  address_summary?: string | null;
  pickup_time?: string | null;
  pickup_time_iso?: string | null;
  estimated_delivery_time: number | null;
  processed_at: string | null;
  created_at: string;
  created_at_iso?: string | null;
  items: OrderItemSummary[];
}

export interface CustomerUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  avatar_url?: string | null;
  promo_emails_enabled: boolean;
  created_at?: string | null;
}

export interface CustomerAccountStats {
  orders_count: number;
  active_orders_count: number;
  delivered_orders_count: number;
  addresses_count: number;
}

export interface GoogleAuthResponse {
  message: string;
  data: {
    token: string;
    token_type: 'Bearer';
    is_new_user: boolean;
    user: CustomerUser;
  };
}

export interface MeResponse {
  data: {
    user: CustomerUser;
    stats: CustomerAccountStats;
  };
}

export interface AboutMissionFeature {
  icon?: string;
  title: string;
  description: string;
}

export interface AboutJourneyItem {
  year: string;
  title: string;
  description: string;
}

export interface AboutPageData {
  intro_image_url: string | null;
  intro_title: string;
  intro_subtitle: string;
  intro_description: string;
  reservation_phone: string;
  mission_title: string;
  mission_subtitle: string;
  mission_description: string;
  mission_features: AboutMissionFeature[];
  video_title: string;
  video_url: string;
  video_background_image_url: string | null;
  journey_title: string;
  journey_subtitle: string;
  journey_description: string;
  journeys: AboutJourneyItem[];
}

export interface CmsPageData {
  slug: string;
  title: string;
  last_updated: string | null;
  content: string;
  plain_content: string;
}

export interface ContactEnquiryPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface NewsletterSubscribeResponse {
  message: string;
  data: {
    email: string;
    subscribed: boolean;
    already_subscribed: boolean;
  };
}
