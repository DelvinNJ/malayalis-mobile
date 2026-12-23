export interface StoreType {
  id: number;
  name: string;
  tagline: string;
  icon: 'utensils' | 'shopping-basket' | 'croissant' | 'sparkles';
}

export interface StoreOpeningHour {
  open: string;
  close: string;
  is_closed: boolean;
}

export interface Store {
  id: number;
  name: string;
  slug: string;
  type_id: number;
  image_url: string;
  phone: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  delivery_radius: number;
  shipping_charge: number;
  min_order_value: number;
  status: boolean;
  is_primary: boolean;
  rating: number;
  eta_minutes: string;
  opening_hours: Record<string, StoreOpeningHour>;
}

export interface Category {
  id: number;
  store_id: number;
  name: string;
  slug: string;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  name: string;
  price: number;
  sale_price: number;
  unit?: string;
  is_active: boolean;
}

export interface ProductReview {
  id: number;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface Product {
  id: number;
  store_id: number;
  store_name: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  sale_price: number | null;
  unit: string;
  type: 'food' | 'grocery';
  image_url: string;
  gallery: string[];
  category_names: string[];
  is_active: boolean;
  rating: number;
  reviews_count: number;
  variants: ProductVariant[];
  reviews: ProductReview[];
}

export interface AdBanner {
  id: number;
  store_id: number;
  product_id: number;
  product_slug: string;
  title: string;
  subtitle: string;
  offer_text: string;
  image_url: string;
  bg_color: string;
}

export interface CartItem {
  id: string;
  product: Product;
  variant: ProductVariant | null;
  quantity: number;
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
  subtotal: number;
  shipping: number;
  discount_amount: number;
  total: number;
  order_notes: string;
  address_summary?: string;
  pickup_time?: string | null;
  estimated_delivery_time: number | null;
  processed_at: string | null;
  created_at: string;
  items: OrderItemSummary[];
}

export interface CustomerUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  promo_emails_enabled: boolean;
}
