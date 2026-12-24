import { apiClient } from './client';
import { CartResponseData } from '../types/models';

export async function fetchCart(): Promise<CartResponseData> {
  const { data } = await apiClient.get<{ data: CartResponseData }>('/cart');
  return data.data;
}

export async function addCartItem(payload: {
  product_id: number;
  variant_id?: number | null;
  quantity?: number;
  replace_cart?: boolean;
}): Promise<CartResponseData> {
  const { data } = await apiClient.post<{ data: CartResponseData }>(
    '/cart/items',
    payload
  );
  return data.data;
}

export async function updateCartItemApi(
  cartId: number,
  quantity: number
): Promise<CartResponseData> {
  const { data } = await apiClient.patch<{ data: CartResponseData }>(
    `/cart/items/${cartId}`,
    { quantity }
  );
  return data.data;
}

export async function removeCartItemApi(
  cartId: number
): Promise<CartResponseData> {
  const { data } = await apiClient.delete<{ data: CartResponseData }>(
    `/cart/items/${cartId}`
  );
  return data.data;
}

export async function clearCartApi(): Promise<CartResponseData> {
  const { data } = await apiClient.delete<{ data: CartResponseData }>('/cart');
  return data.data;
}
