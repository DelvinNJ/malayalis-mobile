import { apiClient } from './client';
import {
  CheckoutPreviewData,
  Coupon,
  CouponValidationResponse,
  Order,
  UserAddress,
} from '../types/models';

export interface SaveAddressPayload {
  type: 'Home' | 'Work' | 'Other';
  address_line_1: string;
  address_line_2?: string;
  city: string;
  postal_code?: string;
  phone: string;
  latitude: number;
  longitude: number;
  is_primary?: boolean;
}

export async function fetchAddresses(): Promise<UserAddress[]> {
  const { data } = await apiClient.get<{ data: UserAddress[] }>('/addresses');
  return data.data;
}

export async function createAddressApi(
  payload: SaveAddressPayload
): Promise<UserAddress> {
  const { data } = await apiClient.post<{ data: UserAddress }>(
    '/addresses',
    payload
  );
  return data.data;
}

export async function updateAddressApi(
  id: number,
  payload: SaveAddressPayload
): Promise<UserAddress> {
  const { data } = await apiClient.patch<{ data: UserAddress }>(
    `/addresses/${id}`,
    payload
  );
  return data.data;
}

export async function deleteAddressApi(id: number): Promise<void> {
  await apiClient.delete(`/addresses/${id}`);
}

export async function fetchCoupons(): Promise<Coupon[]> {
  const { data } = await apiClient.get<{ data: Coupon[] }>('/coupons');
  return data.data;
}

export async function validateCouponApi(
  code: string,
  amount?: number
): Promise<CouponValidationResponse> {
  const { data } = await apiClient.post<CouponValidationResponse>(
    '/checkout/validate-coupon',
    amount !== undefined ? { code, amount } : { code }
  );
  return data;
}

export async function previewCheckoutApi(payload: {
  delivery_type: 'delivery' | 'pickup';
  address_id?: number | null;
  pickup_time?: string | null;
  coupon_code?: string | null;
  coupon_id?: number | null;
}): Promise<CheckoutPreviewData> {
  const { data } = await apiClient.post<{ data: CheckoutPreviewData }>(
    '/checkout/preview',
    payload
  );
  return data.data;
}

export async function placeOrderApi(payload: {
  delivery_type: 'delivery' | 'pickup';
  address_id?: number | null;
  pickup_time?: string | null;
  payment_method: 'COD';
  coupon_id?: number | null;
  coupon_code?: string | null;
  order_notes?: string | null;
}): Promise<Order> {
  const { data } = await apiClient.post<{ data: Order }>('/orders', payload);
  return data.data;
}
