import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Check, ShoppingBag } from 'lucide-react-native';
import { navigateToCartTab } from '../navigation/navigationRef';
import { colors, radius, shadow, spacing } from '../theme/theme';

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface AddToCartAnimationPayload {
  imageUrl?: string | null;
  productName: string;
  quantity?: number;
  startPoint?: ScreenPoint | null;
}

interface FlyingToken {
  id: number;
  imageUrl?: string | null;
  quantity: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

interface ToastState {
  id: number;
  productName: string;
  imageUrl?: string | null;
  quantity: number;
}

interface CartFeedbackContextValue {
  registerCartTarget: (point: ScreenPoint) => void;
  triggerAddToCart: (payload: AddToCartAnimationPayload) => void;
  cartBounceTick: number;
}

const CartFeedbackContext = createContext<CartFeedbackContextValue>({
  registerCartTarget: () => {},
  triggerAddToCart: () => {},
  cartBounceTick: 0,
});

export function useCartFeedback() {
  return useContext(CartFeedbackContext);
}

const BUBBLE_SIZE = 54;

function FlyingCartBubble({
  token,
  onLanded,
  onFinished,
}: {
  token: FlyingToken;
  onLanded: () => void;
  onFinished: (id: number) => void;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  const landedRef = useRef(false);

  useEffect(() => {
    const landTimer = setTimeout(() => {
      if (!landedRef.current) {
        landedRef.current = true;
        onLanded();
      }
    }, 520);

    Animated.timing(progress, {
      toValue: 1,
      duration: 620,
      easing: Easing.bezier(0.22, 0.85, 0.36, 1),
      useNativeDriver: true,
    }).start(() => {
      if (!landedRef.current) {
        landedRef.current = true;
        onLanded();
      }
      onFinished(token.id);
    });

    return () => clearTimeout(landTimer);
  }, [onFinished, onLanded, progress, token.id]);

  // Smooth parabolic arc from tapped product to Cart tab icon
  const dx = token.endX - token.startX;
  const dy = token.endY - token.startY;
  const arcPeak = Math.min(130, Math.max(68, Math.abs(dy) * 0.28 + 45));

  const translateX = progress.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [
      token.startX - BUBBLE_SIZE / 2,
      token.startX - BUBBLE_SIZE / 2 + dx * 0.26,
      token.startX - BUBBLE_SIZE / 2 + dx * 0.56,
      token.startX - BUBBLE_SIZE / 2 + dx * 0.83,
      token.endX - BUBBLE_SIZE / 2,
    ],
  });

  const translateY = progress.interpolate({
    inputRange: [0, 0.2, 0.45, 0.72, 1],
    outputRange: [
      token.startY - BUBBLE_SIZE / 2,
      token.startY - BUBBLE_SIZE / 2 + dy * 0.08 - arcPeak * 0.88,
      token.startY - BUBBLE_SIZE / 2 + dy * 0.32 - arcPeak * 0.72,
      token.startY - BUBBLE_SIZE / 2 + dy * 0.7 - arcPeak * 0.22,
      token.endY - BUBBLE_SIZE / 2,
    ],
  });

  const scale = progress.interpolate({
    inputRange: [0, 0.16, 0.55, 0.88, 1],
    outputRange: [0.5, 1.14, 0.92, 0.44, 0.22],
  });

  const rotate = progress.interpolate({
    inputRange: [0, 0.35, 0.75, 1],
    outputRange: ['0deg', '-14deg', '10deg', '18deg'],
  });

  const opacity = progress.interpolate({
    inputRange: [0, 0.08, 0.84, 1],
    outputRange: [0.2, 1, 1, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.flyingBubble,
        {
          opacity,
          transform: [
            { translateX },
            { translateY },
            { scale },
            { rotate },
          ],
        },
      ]}
    >
      {token.imageUrl ? (
        <Image source={{ uri: token.imageUrl }} style={styles.flyingImage} />
      ) : (
        <View style={styles.flyingFallback}>
          <ShoppingBag size={22} color={colors.white} />
        </View>
      )}
      <View style={styles.flyingQtyBadge}>
        <Text style={styles.flyingQtyText}>+{token.quantity}</Text>
      </View>
    </Animated.View>
  );
}

export function CartFeedbackProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const targetRef = useRef<ScreenPoint | null>(null);
  const nextIdRef = useRef(1);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [flyingTokens, setFlyingTokens] = useState<FlyingToken[]>([]);
  const [cartBounceTick, setCartBounceTick] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastAnim = useRef(new Animated.Value(0)).current;

  const registerCartTarget = useCallback((point: ScreenPoint) => {
    if (
      Number.isFinite(point.x) &&
      Number.isFinite(point.y) &&
      point.x > 0 &&
      point.y > 0
    ) {
      targetRef.current = point;
    }
  }, []);

  const hideToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    Animated.timing(toastAnim, {
      toValue: 0,
      duration: 220,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setToast(null);
    });
  }, [toastAnim]);

  const showToast = useCallback(
    (nextToast: ToastState) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }

      setToast(nextToast);
      toastAnim.stopAnimation();
      toastAnim.setValue(0.2);

      Animated.spring(toastAnim, {
        toValue: 1,
        friction: 7,
        tension: 85,
        useNativeDriver: true,
      }).start();

      toastTimerRef.current = setTimeout(() => {
        hideToast();
      }, 2400);
    },
    [hideToast, toastAnim]
  );

  const handleLanded = useCallback(() => {
    setCartBounceTick((t) => t + 1);
    try {
      Vibration.vibrate(15);
    } catch {
      // Ignore if vibration permission/hardware unavailable
    }
  }, []);

  const handleTokenFinished = useCallback((id: number) => {
    setFlyingTokens((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const triggerAddToCart = useCallback(
    ({ imageUrl, productName, quantity = 1, startPoint }: AddToCartAnimationPayload) => {
      const { width, height } = Dimensions.get('window');

      // Fallback target matches the 3rd tab (Cart) in the 4-tab bottom bar
      const fallbackEnd: ScreenPoint = {
        x: width * 0.625,
        y: height - Math.max(insets.bottom, 8) - 34,
      };
      const end = targetRef.current ?? fallbackEnd;

      const start: ScreenPoint =
        startPoint &&
        Number.isFinite(startPoint.x) &&
        Number.isFinite(startPoint.y) &&
        startPoint.x > 0 &&
        startPoint.y > 0
          ? startPoint
          : { x: width * 0.5, y: height * 0.55 };

      const id = nextIdRef.current++;

      setFlyingTokens((prev) => [
        ...prev.slice(-4),
        {
          id,
          imageUrl,
          quantity,
          startX: start.x,
          startY: start.y,
          endX: end.x,
          endY: end.y,
        },
      ]);

      showToast({ id, productName, imageUrl, quantity });
    },
    [insets.bottom, showToast]
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const value = useMemo(
    () => ({
      registerCartTarget,
      triggerAddToCart,
      cartBounceTick,
    }),
    [registerCartTarget, triggerAddToCart, cartBounceTick]
  );

  return (
    <CartFeedbackContext.Provider value={value}>
      <View style={styles.root}>
        {children}

        {/* Global Flying Item Bubbles */}
        <View style={styles.overlayLayer} pointerEvents="none">
          {flyingTokens.map((token) => (
            <FlyingCartBubble
              key={token.id}
              token={token}
              onLanded={handleLanded}
              onFinished={handleTokenFinished}
            />
          ))}
        </View>

        {/* Global Floating Added-to-Cart Toast */}
        {toast && (
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.toastContainer,
              {
                bottom: Math.max(insets.bottom, 12) + 74,
                opacity: toastAnim,
                transform: [
                  {
                    translateY: toastAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [28, 0],
                    }),
                  },
                  {
                    scale: toastAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.94, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.toastCard}>
              <View style={styles.toastThumbWrap}>
                {toast.imageUrl ? (
                  <Image
                    source={{ uri: toast.imageUrl }}
                    style={styles.toastThumb}
                  />
                ) : (
                  <View style={styles.toastThumbFallback}>
                    <ShoppingBag size={16} color={colors.white} />
                  </View>
                )}
                <View style={styles.toastCheckBadge}>
                  <Check size={9} color={colors.secondary} strokeWidth={3.5} />
                </View>
              </View>

              <View style={styles.toastBody}>
                <Text style={styles.toastTitle} numberOfLines={1}>
                  {toast.quantity > 1
                    ? `${toast.quantity}× ${toast.productName}`
                    : toast.productName}
                </Text>
                <Text style={styles.toastSub}>Added to your basket</Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  hideToast();
                  navigateToCartTab();
                }}
                style={styles.toastActionBtn}
              >
                <Text style={styles.toastActionText}>View Cart</Text>
                <ArrowRight size={13} color={colors.secondary} strokeWidth={2.8} />
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}
      </View>
    </CartFeedbackContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlayLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 900,
    elevation: 30,
  },
  flyingBubble: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
    borderWidth: 2.5,
    borderColor: colors.white,
    backgroundColor: colors.primary,
    ...shadow.floating,
  },
  flyingImage: {
    width: '100%',
    height: '100%',
    borderRadius: BUBBLE_SIZE / 2,
  },
  flyingFallback: {
    width: '100%',
    height: '100%',
    borderRadius: BUBBLE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  flyingQtyBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: colors.accent,
    borderRadius: radius.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  flyingQtyText: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.secondary,
  },
  toastContainer: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 910,
    elevation: 32,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.secondary,
    borderRadius: radius.lg,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(254, 243, 3, 0.25)',
    ...shadow.floating,
  },
  toastThumbWrap: {
    width: 38,
    height: 38,
  },
  toastThumb: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primaryDark,
  },
  toastThumbFallback: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastCheckBadge: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.secondary,
  },
  toastBody: {
    flex: 1,
  },
  toastTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
  toastSub: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.72)',
    marginTop: 1,
  },
  toastActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accent,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  toastActionText: {
    fontSize: 11,
    fontWeight: '900',
    color: colors.secondary,
  },
});
