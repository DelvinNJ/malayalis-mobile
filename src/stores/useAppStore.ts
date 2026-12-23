import { create } from 'zustand';
import {
  COUPONS,
  INITIAL_ADDRESSES,
  INITIAL_ORDERS,
  STORES,
} from '../data/mockData';
import {
  CartItem,
  Coupon,
  CustomerUser,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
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
  // Storefront context
  activeStoreTypeId: number;
  setActiveStoreTypeId: (id: number) => void;

  // Auth & Profile (preview mode ready for Section 4 Google/Apple Sign-In)
  user: CustomerUser | null;
  pushAlertsEnabled: boolean;
  signInDemoUser: (provider: 'google' | 'apple') => void;
  signOut: () => void;
  updateProfile: (name: string, promoEmails: boolean) => void;
  togglePushAlerts: () => void;
  deleteAccount: () => void;

  // Cart (single-store enforced)
  cartItems: CartItem[];
  pendingConflict: PendingCartConflict | null;
  addToCart: (product: Product, variant?: ProductVariant | null, quantity?: number) => boolean;
  resolveConflictAndAdd: () => void;
  dismissConflict: () => void;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  removeCartItem: (itemId: string) => void;
  clearCart: () => void;

  // Addresses (max 3)
  addresses: UserAddress[];
  addAddress: (address: Omit<UserAddress, 'id'>) => { ok: boolean; message?: string };
  updateAddress: (id: number, updates: Partial<UserAddress>) => void;
  deleteAddress: (id: number) => void;
  setPrimaryAddress: (id: number) => void;

  // Orders & Reviews
  orders: Order[];
  coupons: Coupon[];
  placeOrder: (params: {
    deliveryType: 'delivery' | 'pickup';
    address?: UserAddress | null;
    pickupTime?: string | null;
    orderNotes: string;
    coupon?: Coupon | null;
  }) => Order | null;
  advanceOrderStatusDemo: (orderId: number) => void;
  markOrderItemReviewed: (orderId: number, productId: number) => void;
}

const STATUS_SEQUENCE: OrderStatus[] = [
  'pending',
  'processing',
  'ready_for_pickup',
  'picked_up',
  'delivered',
];

export const getItemUnitPrice = (item: CartItem): number =>
  item.variant
    ? item.variant.sale_price
    : (item.product.sale_price ?? item.product.price);

export const useAppStore = create<AppState>((set, get) => ({
  activeStoreTypeId: 1,
  setActiveStoreTypeId: (id) => set({ activeStoreTypeId: id }),

  user: {
    id: 1,
    name: 'Delvin Joseph',
    email: 'delvin@iumami.mt',
    phone: '+356 7912 3456',
    promo_emails_enabled: true,
  },
  pushAlertsEnabled: true,

  signInDemoUser: (provider) =>
    set({
      user: {
        id: 1,
        name: provider === 'apple' ? 'Apple Customer' : 'Delvin Joseph',
        email: provider === 'apple' ? 'customer@privaterelay.appleid.com' : 'delvin@iumami.mt',
        phone: '+356 7912 3456',
        promo_emails_enabled: true,
      },
    }),

  signOut: () => set({ user: null, cartItems: [] }),

  updateProfile: (name, promoEmails) =>
    set((state) => ({
      user: state.user
        ? { ...state.user, name: name.trim() || state.user.name, promo_emails_enabled: promoEmails }
        : null,
    })),

  togglePushAlerts: () => set((state) => ({ pushAlertsEnabled: !state.pushAlertsEnabled })),

  deleteAccount: () => set({ user: null, cartItems: [], addresses: [], orders: [] }),

  cartItems: [],
  pendingConflict: null,

  addToCart: (product, variant = null, quantity = 1) => {
    const { cartItems } = get();
    const resolvedVariant =
      variant ?? (product.variants.length > 0 ? product.variants[0] : null);

    if (cartItems.length > 0 && cartItems[0].product.store_id !== product.store_id) {
      set({
        pendingConflict: {
          product,
          variant: resolvedVariant,
          quantity,
          currentStoreName: cartItems[0].product.store_name,
          newStoreName: product.store_name,
        },
      });
      return false;
    }

    const key = `${product.id}-${resolvedVariant?.id ?? 'base'}`;
    const existing = cartItems.find((i) => i.id === key);

    if (existing) {
      set({
        cartItems: cartItems.map((i) =>
          i.id === key ? { ...i, quantity: Math.min(99, i.quantity + quantity) } : i
        ),
      });
    } else {
      set({
        cartItems: [
          ...cartItems,
          { id: key, product, variant: resolvedVariant, quantity },
        ],
      });
    }
    return true;
  },

  resolveConflictAndAdd: () => {
    const { pendingConflict } = get();
    if (!pendingConflict) return;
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
      pendingConflict: null,
    });
  },

  dismissConflict: () => set({ pendingConflict: null }),

  updateCartQuantity: (itemId, quantity) =>
    set((state) => ({
      cartItems:
        quantity <= 0
          ? state.cartItems.filter((i) => i.id !== itemId)
          : state.cartItems.map((i) =>
              i.id === itemId ? { ...i, quantity: Math.min(99, quantity) } : i
            ),
    })),

  removeCartItem: (itemId) =>
    set((state) => ({
      cartItems: state.cartItems.filter((i) => i.id !== itemId),
    })),

  clearCart: () => set({ cartItems: [] }),

  addresses: INITIAL_ADDRESSES,

  addAddress: (address) => {
    const { addresses } = get();
    if (addresses.length >= 3) {
      return { ok: false, message: 'You can save up to 3 addresses.' };
    }
    const nextId = Math.max(0, ...addresses.map((a) => a.id)) + 1;
    const shouldBePrimary = address.is_primary || addresses.length === 0;
    const updated = shouldBePrimary
      ? addresses.map((a) => ({ ...a, is_primary: false }))
      : addresses;

    set({
      addresses: [{ ...address, id: nextId, is_primary: shouldBePrimary }, ...updated],
    });
    return { ok: true };
  },

  updateAddress: (id, updates) =>
    set((state) => ({
      addresses: state.addresses.map((a) => {
        if (a.id === id) return { ...a, ...updates };
        if (updates.is_primary) return { ...a, is_primary: false };
        return a;
      }),
    })),

  deleteAddress: (id) =>
    set((state) => {
      const remaining = state.addresses.filter((a) => a.id !== id);
      if (remaining.length > 0 && !remaining.some((a) => a.is_primary)) {
        remaining[0] = { ...remaining[0], is_primary: true };
      }
      return { addresses: remaining };
    }),

  setPrimaryAddress: (id) =>
    set((state) => ({
      addresses: state.addresses.map((a) => ({ ...a, is_primary: a.id === id })),
    })),

  orders: INITIAL_ORDERS,
  coupons: COUPONS,

  placeOrder: ({ deliveryType, address, pickupTime, orderNotes, coupon }) => {
    const { cartItems, orders } = get();
    if (cartItems.length === 0) return null;

    const store = STORES.find((s) => s.id === cartItems[0].product.store_id);
    const subtotal = cartItems.reduce(
      (sum, item) => sum + getItemUnitPrice(item) * item.quantity,
      0
    );
    const shipping =
      deliveryType === 'pickup'
        ? 0
        : store && subtotal >= store.min_order_value
          ? 0
          : (store?.shipping_charge ?? 3.0);

    let discount = 0;
    if (coupon && subtotal >= coupon.min_order_amount) {
      if (coupon.discount_type === 'fixed') {
        discount = coupon.discount_value;
      } else {
        discount = subtotal * (coupon.discount_value / 100);
        if (coupon.max_discount_amount) {
          discount = Math.min(discount, coupon.max_discount_amount);
        }
      }
      discount = Math.min(discount, subtotal);
    }

    const total = Math.max(0, subtotal + shipping - discount);
    const nextId = Math.max(100, ...orders.map((o) => o.id)) + 1;
    const orderNumber = `ORD-${100000 + nextId}`;

    const newOrder: Order = {
      id: nextId,
      order_number: orderNumber,
      store_id: store?.id ?? cartItems[0].product.store_id,
      store_name: store?.name ?? cartItems[0].product.store_name,
      store_address: store ? `${store.address}, ${store.city}` : 'Malta',
      delivery_type: deliveryType,
      payment_method: 'COD',
      status: 'pending',
      subtotal,
      shipping,
      discount_amount: discount,
      total,
      order_notes: orderNotes.trim(),
      address_summary: address
        ? `${address.address_line_1}, ${address.city}`
        : undefined,
      pickup_time: pickupTime ?? null,
      estimated_delivery_time: null,
      processed_at: null,
      created_at: 'Just now',
      items: cartItems.map((item, idx) => ({
        id: idx + 1,
        product_id: item.product.id,
        product_name: item.product.name,
        variant_name: item.variant?.name ?? null,
        quantity: item.quantity,
        price: getItemUnitPrice(item),
        reviewed: false,
      })),
    };

    set({
      orders: [newOrder, ...orders],
      cartItems: [],
    });

    return newOrder;
  },

  advanceOrderStatusDemo: (orderId) =>
    set((state) => ({
      orders: state.orders.map((order) => {
        if (order.id !== orderId) return order;
        const idx = STATUS_SEQUENCE.indexOf(order.status);
        if (idx === -1 || idx >= STATUS_SEQUENCE.length - 1) return order;
        const nextStatus = STATUS_SEQUENCE[idx + 1];
        return {
          ...order,
          status: nextStatus,
          processed_at:
            nextStatus === 'processing'
              ? new Date().toISOString()
              : order.processed_at,
          estimated_delivery_time:
            nextStatus === 'processing'
              ? 25
              : order.estimated_delivery_time,
        };
      }),
    })),

  markOrderItemReviewed: (orderId, productId) =>
    set((state) => ({
      orders: state.orders.map((order) =>
        order.id !== orderId
          ? order
          : {
              ...order,
              items: order.items.map((item) =>
                item.product_id === productId ? { ...item, reviewed: true } : item
              ),
            }
      ),
    })),
}));
