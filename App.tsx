import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { SingleStoreConflictModal } from './src/components/SingleStoreConflictModal';
import { AppSplashLoader } from './src/components/AppSplashLoader';
import { CartFeedbackProvider } from './src/context/CartFeedbackContext';
import { configureGoogleSignIn } from './src/config/googleAuth';
import { navigateToOrderTracking } from './src/navigation/navigationRef';
import { setupPushNotificationListeners } from './src/notifications/pushNotifications';
import { loadAuthToken } from './src/storage/tokenStorage';
import { useAppStore } from './src/stores/useAppStore';

export default function App() {
  const loadBootstrap = useAppStore((s) => s.loadBootstrap);
  const hydrateAuth = useAppStore((s) => s.hydrateAuth);
  const apiStatus = useAppStore((s) => s.apiStatus);

  useEffect(() => {
    configureGoogleSignIn();
    loadBootstrap();
    hydrateAuth();

    const unsubscribePush = setupPushNotificationListeners({
      isAuthenticated: async () => {
        const state = useAppStore.getState();
        if (state.authToken) return true;
        if (state.authInitialized) return false;
        return Boolean(await loadAuthToken());
      },
      onOpenOrder: (orderId) => {
        navigateToOrderTracking(orderId);
      },
      onOrderStatusReceived: (orderId, status) => {
        const state = useAppStore.getState();
        if (status) {
          state.applyRealtimeOrderStatus(orderId, status);
        }
        state.fetchSingleOrder(orderId);
      },
      onTokenRefreshed: () => {
        const state = useAppStore.getState();
        if (state.authToken && state.pushAlertsEnabled) {
          state.syncPushRegistration();
        }
      },
    });

    return () => {
      unsubscribePush();
    };
  }, [loadBootstrap, hydrateAuth]);

  const isBootstrapReady = apiStatus === 'connected' || apiStatus === 'offline';

  return (
    <SafeAreaProvider>
      <CartFeedbackProvider>
        <RootNavigator />
        <SingleStoreConflictModal />
        <AppSplashLoader isReady={isBootstrapReady} />
      </CartFeedbackProvider>
    </SafeAreaProvider>
  );
}
