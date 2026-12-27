import React from 'react';
import { Text, TouchableOpacity } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { AppSplashLoader } from '../src/components/AppSplashLoader';
import { AnimatedPressScale } from '../src/components/AnimatedPressScale';
import {
  HomeSkeleton,
  ProductDetailSkeleton,
  ProductGridSkeleton,
  StoreDetailSkeleton,
  StoreListSkeleton,
} from '../src/components/SkeletonLoader';
import {
  CartFeedbackProvider,
  useCartFeedback,
} from '../src/context/CartFeedbackContext';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('lucide-react-native', () => ({
  ArrowRight: 'ArrowRight',
  Check: 'Check',
  ShoppingBag: 'ShoppingBag',
}));

jest.mock('../src/navigation/navigationRef', () => ({
  navigateToCartTab: jest.fn(),
}));

describe('Mobile animation components', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  test('AppSplashLoader renders brand loader and cleans up on unmount', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(<AppSplashLoader isReady={false} />);
    });

    const texts = renderer.root
      .findAllByType(Text)
      .map((node) => node.props.children);
    expect(texts).toContain('iUMAMi');

    await ReactTestRenderer.act(async () => {
      renderer.update(<AppSplashLoader isReady />);
      jest.advanceTimersByTime(2200);
    });

    await ReactTestRenderer.act(async () => {
      renderer.unmount();
    });
  });

  test('CartFeedbackProvider launches flying bubble, increments bounce tick, and shows toast', async () => {
    const bounceHistory: number[] = [];

    function Harness() {
      const { registerCartTarget, triggerAddToCart, cartBounceTick } =
        useCartFeedback();
      bounceHistory.push(cartBounceTick);

      return (
        <TouchableOpacity
          testID="trigger-add"
          onPress={() => {
            registerCartTarget({ x: 250, y: 780 });
            triggerAddToCart({
              imageUrl: 'https://example.com/biryani.jpg',
              productName: 'Malabar Chicken Biryani',
              quantity: 2,
              startPoint: { x: 100, y: 300 },
            });
          }}
        >
          <Text>Add</Text>
        </TouchableOpacity>
      );
    }

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <CartFeedbackProvider>
          <Harness />
        </CartFeedbackProvider>
      );
    });

    const triggerBtn = renderer.root.findByProps({ testID: 'trigger-add' });

    await ReactTestRenderer.act(async () => {
      triggerBtn.props.onPress();
    });

    const toastTexts = renderer.root
      .findAllByType(Text)
      .map((node) => node.props.children);
    expect(toastTexts).toContain('2× Malabar Chicken Biryani');
    expect(toastTexts).toContain('Added to your basket');
    expect(toastTexts).toContain('View Cart');

    // Advance past bubble landing (520ms) to verify bounce tick increments
    await ReactTestRenderer.act(async () => {
      jest.advanceTimersByTime(650);
    });
    expect(bounceHistory[bounceHistory.length - 1]).toBeGreaterThanOrEqual(1);

    await ReactTestRenderer.act(async () => {
      renderer.unmount();
    });
  });

  test('AnimatedPressScale and Skeleton loaders render cleanly', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      renderer = ReactTestRenderer.create(
        <AnimatedPressScale onPress={() => {}}>
          <HomeSkeleton />
          <ProductGridSkeleton rows={2} />
          <StoreListSkeleton count={2} />
          <StoreDetailSkeleton />
          <ProductDetailSkeleton />
        </AnimatedPressScale>
      );
    });

    expect(renderer.toJSON()).not.toBeNull();

    await ReactTestRenderer.act(async () => {
      renderer.unmount();
    });
  });
});
