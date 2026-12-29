import {
  getAuth,
  signOut as firebaseSignOut,
} from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { create } from 'zustand';
import { fetchBootstrap, fetchHealth } from '../api/bootstrapApi';
import {
  fetchCurrentUser,
  loginWithGoogleIdToken,
  logoutFromApi,
} from '../api/authApi';
import {
  addCartItem,
  clearCartApi,
  fetchCart,
  removeCartItemApi,
  updateCartItemApi,
} from '../api/cartApi';
import {
  createAddressApi,
  deleteAddressApi,
  fetchAddresses,
  fetchCoupons,
  placeOrderApi,
  SaveAddressPayload,
  updateAddressApi,
} from '../api/checkoutApi';
import {
  fetchOrderDetail,
  fetchOrders,
  submitReviewApi,
} from '../api/orderApi';
import {
  registerUnauthorizedHandler,
  setApiAuthToken,
} from '../api/client';
import {
  clearAuthToken,
  loadAuthToken,
  saveAuthToken,
} from '../storage/tokenStorage';
import {
  deleteLocalFcmToken,
  registerPushTokenWithBackend,
  unregisterPushTokenFromBackend,
} from '../notifications/pushNotifications';
import {
  ApiCartItem,
  CartItem,
  CartResponseData,
  Coupon,
  CustomerAccountStats,
  CustomerUser,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
  RealtimeConfig,
  Store,
  StoreType,
  SupportContact,
  UserAddress,
} from '../types/models';

interface PendingCartConflict {
  product: Product;
  variant: ProductVariant | null;
  quantity: number;
  currentStoreName: string;
  newStoreName: string;
}

interface AppState {
  // Section 1: API Health & Bootstrap
  storeTypes: StoreType[];
  apiStatus: 'idle' | 'loading' | 'connected' | 'offline';
  apiVersion: string | null;
  maintenanceMode: boolean;
  apiError: string | null;
  supportContact: SupportContact | null;
  realtimeConfig: RealtimeConfig | null;
  loadBootstrap: () => Promise<void>;

  // Storefront context
  activeStoreTypeId: number | null;
  setActiveStoreTypeId: (id: number) => void;

  // Section 3: Customer Auth (Google Sign-In + Sanctum Keychain Token)
  user: CustomerUser | null;
  authToken: string | null;
  authLoading: boolean;
  authInitialized: boolean;
  accountStats: CustomerAccountStats | null;
  pushAlertsEnabled: boolean;
  fcmToken: string | null;
  hydrateAuth: () => Promise<void>;
  completeGoogleSignIn: (idToken: string) => Promise<CustomerUser>;
  refreshMe: () => Promise<void>;
  signOut: () => Promise<void>;
  clearSessionLocally: () => Promise<void>;
  updateProfile: (name: string, promoEmails: boolean, phone?: string) => void;
  syncPushRegistration: () => Promise<boolean>;
  togglePushAlerts: () => Promise<boolean>;
  deleteAccount: () => Promise<void>;

  // Section 4: Single-Store Cart (synced with Laravel backend)
  cartItems: CartItem[];
  cartStore: Store | null;
  cartSummary: Omit<CartResponseData, 'items' | 'store'> | null;
  cartLoading: boolean;
  pendingConflict: PendingCartConflict | null;
  syncCart: () => Promise<void>;
  addToCart: (product: Product, variant?: ProductVariant | null, quantity?: number) => boolean;
  resolveConflictAndAdd: () => Promise<void>;
  dismissConflict: () => void;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;

  // Section 5: Addresses, Coupons & Checkout
  addresses: UserAddress[];
  addressesLoading: boolean;
  coupons: Coupon[];
  couponsLoading: boolean;
  syncAddresses: () => Promise<void>;
  addAddress: (address: SaveAddressPayload) => Promise<{ ok: boolean; message?: string }>;
  updateAddress: (id: number, updates: SaveAddressPayload) => Promise<{ ok: boolean; message?: string }>;
  deleteAddress: (id: number) => Promise<void>;
  setPrimaryAddress: (id: number) => Promise<void>;
  syncCoupons: () => Promise<void>;
  submitOrder: (params: {
    deliveryType: 'delivery' | 'pickup';
    address?: UserAddress | null;
    pickupTimeIso?: string | null;
    orderNotes?: string;
    couponId?: number | null;
    couponCode?: string | null;
  }) => Promise<Order>;

  // Section 6: Orders, Live Status & Verified Reviews
  orders: Order[];
  ordersLoading: boolean;
  syncOrders: () => Promise<void>;
  fetchSingleOrder: (orderId: number) => Promise<Order | null>;
  applyRealtimeOrderStatus: (orderId: number, status: OrderStatus, deliveryStatus?: string | null) => void;
  submitOrderReview: (params: {
    orderId: number;
    productId: number;
    rating: number;
    comment?: string;
  }) => Promise<void>;
}

export const getItemUnitPrice = (item: CartItem): number =>
  item.variant
    ? (item.variant.sale_price ?? item.variant.price)
    : (item.product.sale_price ?? item.product.price);

function mapApiCartItems(items: ApiCartItem[]): CartItem[] {
  return items.map((row) => ({
    id: String(row.id),
    serverCartId: row.id,
    product: row.product,
    variant: row.variant,
    quantity: row.quantity,
  }));
}

export const useAppStore = create<AppState>((set, get) => ({
  storeTypes: [],
  apiStatus: 'idle',
  apiVersion: null,
  maintenanceMode: false,
  apiError: null,
  supportContact: null,
  realtimeConfig: null,

  loadBootstrap: async () => {
    set({ apiStatus: 'loading', apiError: null });
    try {
      const [bootstrapPayload, healthResult] = await Promise.all([
        fetchBootstrap(),
        fetchHealth().catch(() => null),
      ]);

      const liveTypes = bootstrapPayload.store_types ?? [];
      const currentActive = get().activeStoreTypeId;
      const activeExists =
        currentActive !== null && liveTypes.some((t) => t.id === currentActive);
      const nextActiveId = activeExists
        ? currentActive
        : (bootstrapPayload.default_store_type_id ?? liveTypes[0]?.id ?? null);

      set({
        storeTypes: liveTypes,
        activeStoreTypeId: nextActiveId,
        supportContact: bootstrapPayload.contact ?? null,
        realtimeConfig: bootstrapPayload.realtime ?? null,
        apiVersion: healthResult?.api_version ?? 'v1',
        maintenanceMode: Boolean(healthResult?.maintenance),
        apiStatus: 'connected',
        apiError: null,
      });
    } catch (err: any) {
      const isMaintenance = err?.response?.status === 503;
      const msg =
        err?.response?.data?.message ||
        'Unable to reach the iUMAMi server. Pull down to retry.';
      set({
        apiStatus: 'offline',
        maintenanceMode: isMaintenance,
        apiError: msg,
      });
    }
  },

  activeStoreTypeId: null,
  setActiveStoreTypeId: (id) => set({ activeStoreTypeId: id }),

  user: null,
  authToken: null,
  authLoading: false,
  authInitialized: false,
  accountStats: null,
  pushAlertsEnabled: true,
  fcmToken: null,

  hydrateAuth: async () => {
    set({ authLoading: true });
    try {
      const storedToken = await loadAuthToken();
      if (!storedToken) {
        setApiAuthToken(null);
        set({
          user: null,
          authToken: null,
          accountStats: null,
          authInitialized: true,
          authLoading: false,
        });
        return;
      }

      setApiAuthToken(storedToken);
      const me = await fetchCurrentUser();
      set({
        user: me.user,
        authToken: storedToken,
        accountStats: me.stats,
        authInitialized: true,
        authLoading: false,
      });

      Promise.all([
        get().syncCart(),
        get().syncAddresses(),
        get().syncOrders(),
        get().syncCoupons(),
        get().pushAlertsEnabled ? get().syncPushRegistration() : Promise.resolve(false),
      ]).catch(() => {});
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        await deleteLocalFcmToken();
        await clearAuthToken();
        setApiAuthToken(null);
        set({
          user: null,
          authToken: null,
          fcmToken: null,
          accountStats: null,
          authInitialized: true,
          authLoading: false,
        });
      } else {
        set({ authInitialized: true, authLoading: false });
      }
    }
  },

  completeGoogleSignIn: async (idToken: string) => {
    set({ authLoading: true });
    try {
      const guestCartItems = get().cartItems.filter((i) => !i.serverCartId);
      const result = await loginWithGoogleIdToken(idToken);
      setApiAuthToken(result.token);
      await saveAuthToken(result.token);

      set({
        user: result.user,
        authToken: result.token,
        authInitialized: true,
        authLoading: false,
      });

      // Push any items added while browsing as guest into the live server cart
      try {
        const serverCart = await fetchCart();
        if (serverCart.items.length === 0 && guestCartItems.length > 0) {
          for (const item of guestCartItems) {
            await addCartItem({
              product_id: item.product.id,
              variant_id: item.variant?.id ?? null,
              quantity: item.quantity,
            }).catch(() => {});
          }
        }
      } catch {
        // Ignore guest cart migration error
      }

      Promise.all([
        get().refreshMe(),
        get().syncCart(),
        get().syncAddresses(),
        get().syncOrders(),
        get().syncCoupons(),
        get().pushAlertsEnabled ? get().syncPushRegistration() : Promise.resolve(false),
      ]).catch(() => {});

      return result.user;
    } catch (err) {
      set({ authLoading: false });
      throw err;
    }
  },

  refreshMe: async () => {
    if (!get().authToken) return;
    try {
      const me = await fetchCurrentUser();
      set({ user: me.user, accountStats: me.stats });
    } catch {
      // 401 handled by interceptor
    }
  },

  clearSessionLocally: async () => {
    await deleteLocalFcmToken();
    await clearAuthToken();
    setApiAuthToken(null);
    set({
      user: null,
      authToken: null,
      fcmToken: null,
      accountStats: null,
      cartItems: [],
      cartStore: null,
      cartSummary: null,
      addresses: [],
      orders: [],
      coupons: [],
    });
  },

  signOut: async () => {
    const token = get().authToken;
    const fcmToken = get().fcmToken;
    if (token) {
      const removedFcmToken = await unregisterPushTokenFromBackend(fcmToken);
      try {
        await logoutFromApi(false, removedFcmToken);
      } catch {
        // Still clear local session if offline
      }
    } else {
      await deleteLocalFcmToken();
    }
    try {
      await firebaseSignOut(getAuth());
    } catch {
      // Ignore
    }
    try {
      await GoogleSignin.signOut();
    } catch {
      // Ignore
    }
    set({ fcmToken: null });
    await get().clearSessionLocally();
  },

  updateProfile: (name, promoEmails, phone) =>
    set((state) => ({
      user: state.user
        ? {
            ...state.user,
            name: name.trim() || state.user.name,
            phone: phone !== undefined ? phone.trim() : state.user.phone,
            promo_emails_enabled: promoEmails,
          }
        : null,
    })),

  syncPushRegistration: async () => {
    if (!get().authToken) return false;
    const token = await registerPushTokenWithBackend();
    if (token) {
      set({ fcmToken: token, pushAlertsEnabled: true });
      return true;
    }
    return false;
  },

  togglePushAlerts: async () => {
    const currentlyEnabled = get().pushAlertsEnabled;
    if (currentlyEnabled) {
      set({ pushAlertsEnabled: false });
      if (get().authToken) {
        await unregisterPushTokenFromBackend(get().fcmToken);
        set({ fcmToken: null });
      }
      return false;
    }

    if (!get().authToken) {
      set({ pushAlertsEnabled: true });
      return true;
    }

    const token = await registerPushTokenWithBackend();
    if (token) {
      set({ pushAlertsEnabled: true, fcmToken: token });
      return true;
    }

    set({ pushAlertsEnabled: false });
    return false;
  },

  deleteAccount: async () => {
    if (get().authToken) {
      await unregisterPushTokenFromBackend(get().fcmToken);
    }
    try {
      await firebaseSignOut(getAuth());
    } catch {
      // Ignore
    }
    try {
      await GoogleSignin.signOut();
    } catch {
      // Ignore
    }
    set({ fcmToken: null });
    await get().clearSessionLocally();
  },

  // --- Section 4: Single-Store Cart ---
  cartItems: [],
  cartStore: null,
  cartSummary: null,
  cartLoading: false,
  pendingConflict: null,

  syncCart: async () => {
    if (!get().authToken) return;
    set({ cartLoading: true });
    try {
      const res = await fetchCart();
      set({
        cartItems: mapApiCartItems(res.items),
        cartStore: res.store,
        cartSummary: {
          items_count: res.items_count,
          subtotal: res.subtotal,
          estimated_shipping: res.estimated_shipping,
          free_delivery_threshold: res.free_delivery_threshold,
          remaining_for_free_delivery: res.remaining_for_free_delivery,
          estimated_total: res.estimated_total,
        },
      });
    } catch {
      // Preserve current state on network hiccup
    } finally {
      set({ cartLoading: false });
    }
  },

  addToCart: (product, variant = null, quantity = 1) => {
    const { cartItems, authToken } = get();
    const resolvedVariant =
      variant ?? (product.variants.length > 0 ? product.variants[0] : null);

    if (
      cartItems.length > 0 &&
      cartItems[0].product.store_id !== product.store_id
    ) {
      set({
        pendingConflict: {
          product,
          variant: resolvedVariant,
          quantity,
          currentStoreName:
            get().cartStore?.name || cartItems[0].product.store_name,
          newStoreName: product.store_name,
        },
      });
      return false;
    }

    if (authToken) {
      addCartItem({
        product_id: product.id,
        variant_id: resolvedVariant?.id ?? null,
        quantity,
      })
        .then((res) => {
          set({
            cartItems: mapApiCartItems(res.items),
            cartStore: res.store,
            cartSummary: {
              items_count: res.items_count,
              subtotal: res.subtotal,
              estimated_shipping: res.estimated_shipping,
              free_delivery_threshold: res.free_delivery_threshold,
              remaining_for_free_delivery: res.remaining_for_free_delivery,
              estimated_total: res.estimated_total,
            },
          });
        })
        .catch((err: any) => {
          if (err?.response?.status === 409) {
            const payload = err.response.data;
            set({
              pendingConflict: {
                product,
                variant: resolvedVariant,
                quantity,
                currentStoreName:
                  payload?.current_store?.name || 'Current Store',
                newStoreName: payload?.new_store?.name || product.store_name,
              },
            });
          }
        });
      return true;
    }

    // Guest basket (migrated to server automatically upon Google Sign-In)
    const key = `${product.id}-${resolvedVariant?.id ?? 'base'}`;
    const existing = cartItems.find((i) => i.id === key);

    if (existing) {
      set({
        cartItems: cartItems.map((i) =>
          i.id === key
            ? { ...i, quantity: Math.min(99, i.quantity + quantity) }
            : i
        ),
        cartStore: product.store ?? get().cartStore,
      });
    } else {
      set({
        cartItems: [
          ...cartItems,
          { id: key, product, variant: resolvedVariant, quantity },
        ],
        cartStore: product.store ?? get().cartStore,
      });
    }
    return true;
  },

  resolveConflictAndAdd: async () => {
    const { pendingConflict, authToken } = get();
    if (!pendingConflict) return;

    if (authToken) {
      set({ pendingConflict: null, cartLoading: true });
      try {
        const res = await addCartItem({
          product_id: pendingConflict.product.id,
          variant_id: pendingConflict.variant?.id ?? null,
          quantity: pendingConflict.quantity,
          replace_cart: true,
        });
        set({
          cartItems: mapApiCartItems(res.items),
          cartStore: res.store,
          cartSummary: {
            items_count: res.items_count,
            subtotal: res.subtotal,
            estimated_shipping: res.estimated_shipping,
            free_delivery_threshold: res.free_delivery_threshold,
            remaining_for_free_delivery: res.remaining_for_free_delivery,
            estimated_total: res.estimated_total,
          },
        });
      } finally {
        set({ cartLoading: false });
      }
      return;
    }

    const key = `${pendingConflict.product.id}-${pendingConflict.variant?.id ?? 'base'}`;
    set({
      cartItems: [
        {
          id: key,
          product: pendingConflict.product,
          variant: pendingConflict.variant,
          quantity: pendingConflict.quantity,
        },
      ],
      cartStore: pendingConflict.product.store ?? null,
      pendingConflict: null,
    });
  },

  dismissConflict: () => set({ pendingConflict: null }),

  updateCartQuantity: async (itemId, quantity) => {
    const { authToken, cartItems } = get();
    const target = cartItems.find((i) => i.id === itemId);

    if (authToken && target?.serverCartId) {
      try {
        const res =
          quantity <= 0
            ? await removeCartItemApi(target.serverCartId)
            : await updateCartItemApi(
                target.serverCartId,
                Math.min(99, quantity)
              );
        set({
          cartItems: mapApiCartItems(res.items),
          cartStore: res.store,
          cartSummary: {
            items_count: res.items_count,
            subtotal: res.subtotal,
            estimated_shipping: res.estimated_shipping,
            free_delivery_threshold: res.free_delivery_threshold,
            remaining_for_free_delivery: res.remaining_for_free_delivery,
            estimated_total: res.estimated_total,
          },
        });
        return;
      } catch {
        return;
      }
    }

    set((state) => ({
      cartItems:
        quantity <= 0
          ? state.cartItems.filter((i) => i.id !== itemId)
          : state.cartItems.map((i) =>
              i.id === itemId
                ? { ...i, quantity: Math.min(99, quantity) }
                : i
            ),
    }));
  },

  removeCartItem: async (itemId) => {
    const { authToken, cartItems } = get();
    const target = cartItems.find((i) => i.id === itemId);

    if (authToken && target?.serverCartId) {
      try {
        const res = await removeCartItemApi(target.serverCartId);
        set({
          cartItems: mapApiCartItems(res.items),
          cartStore: res.store,
          cartSummary: {
            items_count: res.items_count,
            subtotal: res.subtotal,
            estimated_shipping: res.estimated_shipping,
            free_delivery_threshold: res.free_delivery_threshold,
            remaining_for_free_delivery: res.remaining_for_free_delivery,
            estimated_total: res.estimated_total,
          },
        });
        return;
      } catch {
        return;
      }
    }

    set((state) => ({
      cartItems: state.cartItems.filter((i) => i.id !== itemId),
    }));
  },

  clearCart: async () => {
    if (get().authToken) {
      try {
        const res = await clearCartApi();
        set({
          cartItems: mapApiCartItems(res.items),
          cartStore: res.store,
          cartSummary: {
            items_count: res.items_count,
            subtotal: res.subtotal,
            estimated_shipping: res.estimated_shipping,
            free_delivery_threshold: res.free_delivery_threshold,
            remaining_for_free_delivery: res.remaining_for_free_delivery,
            estimated_total: res.estimated_total,
          },
        });
        return;
      } catch {
        return;
      }
    }
    set({ cartItems: [], cartStore: null, cartSummary: null });
  },

  // --- Section 5: Addresses, Coupons & Checkout ---
  addresses: [],
  addressesLoading: false,
  coupons: [],
  couponsLoading: false,

  syncAddresses: async () => {
    if (!get().authToken) {
      set({ addresses: [] });
      return;
    }
    set({ addressesLoading: true });
    try {
      const list = await fetchAddresses();
      set({ addresses: list });
    } catch {
      // Preserve current state on network hiccup
    } finally {
      set({ addressesLoading: false });
    }
  },

  addAddress: async (payload) => {
    if (!get().authToken) {
      return { ok: false, message: 'Please sign in with Google to save addresses.' };
    }
    try {
      await createAddressApi(payload);
      await get().syncAddresses();
      get().refreshMe();
      return { ok: true };
    } catch (err: any) {
      const firstErr =
        err?.response?.data?.errors &&
        Object.values(err.response.data.errors).flat()[0];
      return {
        ok: false,
        message:
          (typeof firstErr === 'string' ? firstErr : null) ||
          err?.response?.data?.message ||
          'Could not save address.',
      };
    }
  },

  updateAddress: async (id, payload) => {
    if (!get().authToken) {
      return { ok: false, message: 'Please sign in with Google first.' };
    }
    try {
      await updateAddressApi(id, payload);
      await get().syncAddresses();
      return { ok: true };
    } catch (err: any) {
      const firstErr =
        err?.response?.data?.errors &&
        Object.values(err.response.data.errors).flat()[0];
      return {
        ok: false,
        message:
          (typeof firstErr === 'string' ? firstErr : null) ||
          err?.response?.data?.message ||
          'Could not update address.',
      };
    }
  },

  deleteAddress: async (id) => {
    if (!get().authToken) return;
    try {
      await deleteAddressApi(id);
      await get().syncAddresses();
      get().refreshMe();
    } catch {
      // Ignore
    }
  },

  setPrimaryAddress: async (id) => {
    const target = get().addresses.find((a) => a.id === id);
    if (!target || !get().authToken) return;

    await get().updateAddress(id, {
      type: target.type,
      address_line_1: target.address_line_1,
      address_line_2: target.address_line_2,
      city: target.city,
      postal_code: target.postal_code,
      phone: target.phone,
      latitude: target.latitude,
      longitude: target.longitude,
      is_primary: true,
    });
  },

  syncCoupons: async () => {
    if (!get().authToken) {
      set({ coupons: [] });
      return;
    }
    set({ couponsLoading: true });
    try {
      const list = await fetchCoupons();
      set({ coupons: list });
    } catch {
      // Preserve current state on network hiccup
    } finally {
      set({ couponsLoading: false });
    }
  },

  submitOrder: async ({
    deliveryType,
    address,
    pickupTimeIso,
    orderNotes,
    couponId,
    couponCode,
  }) => {
    const created = await placeOrderApi({
      delivery_type: deliveryType,
      address_id: deliveryType === 'delivery' ? (address?.id ?? null) : null,
      pickup_time: deliveryType === 'pickup' ? (pickupTimeIso ?? null) : null,
      payment_method: 'COD',
      coupon_id: couponId ?? null,
      coupon_code: couponCode ?? null,
      order_notes: orderNotes?.trim() || null,
    });

    set((state) => ({
      orders: [created, ...state.orders.filter((o) => o.id !== created.id)],
      cartItems: [],
      cartStore: null,
      cartSummary: null,
    }));

    get().refreshMe();
    return created;
  },

  // --- Section 6: Orders, Live Status & Reviews ---
  orders: [],
  ordersLoading: false,

  syncOrders: async () => {
    if (!get().authToken) {
      set({ orders: [] });
      return;
    }
    set({ ordersLoading: true });
    try {
      const res = await fetchOrders(1);
      set({ orders: res.data });
    } catch {
      // Preserve current state on network hiccup
    } finally {
      set({ ordersLoading: false });
    }
  },

  fetchSingleOrder: async (orderId: number) => {
    if (!get().authToken) {
      return null;
    }
    try {
      const order = await fetchOrderDetail(orderId);
      set((state) => {
        const exists = state.orders.some((o) => o.id === order.id);
        return {
          orders: exists
            ? state.orders.map((o) => (o.id === order.id ? order : o))
            : [order, ...state.orders],
        };
      });
      return order;
    } catch {
      return get().orders.find((o) => o.id === orderId) ?? null;
    }
  },

  applyRealtimeOrderStatus: (orderId, status, deliveryStatus) => {
    set((state) => ({
      orders: state.orders.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status,
              delivery_status:
                deliveryStatus !== undefined
                  ? deliveryStatus
                  : order.delivery_status,
            }
          : order
      ),
    }));
  },

  submitOrderReview: async ({ orderId, productId, rating, comment }) => {
    await submitReviewApi({
      order_id: orderId,
      product_id: productId,
      rating,
      comment: comment?.trim() || undefined,
    });

    set((state) => ({
      orders: state.orders.map((order) =>
        order.id !== orderId
          ? order
          : {
              ...order,
              items: order.items.map((item) =>
                item.product_id === productId
                  ? { ...item, reviewed: true }
                  : item
              ),
            }
      ),
    }));
  },
}));

registerUnauthorizedHandler(() => {
  useAppStore.getState().clearSessionLocally();
});
