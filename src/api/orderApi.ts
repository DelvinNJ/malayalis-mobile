import { apiClient } from './client';
import { Order, OrderListResponse } from '../types/models';

export async function fetchOrders(page = 1): Promise<OrderListResponse> {
  const { data } = await apiClient.get<OrderListResponse>('/orders', {
    params: { page, per_page: 20 },
  });
  return data;
}

export async function fetchOrderDetail(orderId: number): Promise<Order> {
  const { data } = await apiClient.get<{ data: Order }>(`/orders/${orderId}`);
  return data.data;
}

export async function submitReviewApi(payload: {
  order_id: number;
  product_id: number;
  rating: number;
  comment?: string;
}): Promise<{ message: string }> {
  const { data } = await apiClient.post<{ message: string }>(
    '/reviews',
    payload
  );
  return data;
}

export async function registerDeviceTokenApi(payload: {
  token: string;
  platform: 'android' | 'ios';
  device_name?: string;
}): Promise<void> {
  await apiClient.post('/device-tokens', payload);
}

export async function removeDeviceTokenApi(token: string): Promise<void> {
  await apiClient.delete('/device-tokens', { data: { token } });
}
