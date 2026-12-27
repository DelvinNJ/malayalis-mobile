import { createNavigationContainerRef } from '@react-navigation/native';
import { RootStackParamList } from './types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

let pendingOrderId: number | null = null;

export function navigateToOrderTracking(orderId: number): void {
  if (!Number.isFinite(orderId) || orderId <= 0) {
    return;
  }

  if (navigationRef.isReady()) {
    navigationRef.navigate('OrderTracking', { orderId });
  } else {
    pendingOrderId = orderId;
  }
}

export function navigateToCartTab(): void {
  if (navigationRef.isReady()) {
    navigationRef.navigate('MainTabs', { screen: 'CartTab' });
  }
}

export function flushPendingNavigation(): void {
  if (pendingOrderId !== null && navigationRef.isReady()) {
    const targetId = pendingOrderId;
    pendingOrderId = null;
    navigationRef.navigate('OrderTracking', { orderId: targetId });
  }
}
