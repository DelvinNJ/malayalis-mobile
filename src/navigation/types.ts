import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  HomeTab: undefined;
  MenuTab:
    | {
        initialSearch?: string;
        initialStoreId?: number;
        initialCategory?: string;
        initialMode?: 'products' | 'stores';
      }
    | undefined;
  CartTab: undefined;
  ProfileTab: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  StoreDetail: { storeId?: number; slug?: string };
  ProductDetail: { productId?: number; slug?: string; initialVariantId?: number };
  Checkout: undefined;
  Orders: undefined;
  OrderTracking: { orderId: number };
  Addresses: undefined;
  Coupons: undefined;
  Cms: { slug: 'about-us' | 'contact-us' | 'terms-and-conditions' | 'privacy-policy' };
  Auth: undefined;
};
