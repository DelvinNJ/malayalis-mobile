import React, { useCallback, useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, ShoppingBag, User, UtensilsCrossed } from 'lucide-react-native';
import { HomeScreen } from '../screens/HomeScreen';
import { MenuScreen } from '../screens/MenuScreen';
import { CartScreen } from '../screens/CartScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { useCartFeedback } from '../context/CartFeedbackContext';
import { useAppStore } from '../stores/useAppStore';
import { colors } from '../theme/theme';
import { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

function CartTabIcon({ color, size }: { color: string; size: number }) {
  const cartCount = useAppStore((s) =>
    s.cartItems.reduce((sum, item) => sum + item.quantity, 0)
  );
  const { registerCartTarget, cartBounceTick } = useCartFeedback();
  const iconWrapRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const bounceScale = useRef(new Animated.Value(1)).current;
  const badgeScale = useRef(new Animated.Value(1)).current;
  const ringScale = useRef(new Animated.Value(0.6)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;
  const prevCountRef = useRef(cartCount);

  const measureTarget = useCallback(() => {
    iconWrapRef.current?.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) {
        registerCartTarget({ x: x + width / 2, y: y + height / 2 });
      }
    });
  }, [registerCartTarget]);

  const playCartPop = useCallback(() => {
    bounceScale.stopAnimation();
    badgeScale.stopAnimation();
    ringScale.stopAnimation();
    ringOpacity.stopAnimation();

    ringScale.setValue(0.65);
    ringOpacity.setValue(0.9);

    Animated.parallel([
      Animated.sequence([
        Animated.spring(bounceScale, {
          toValue: 1.28,
          friction: 4,
          tension: 220,
          useNativeDriver: true,
        }),
        Animated.spring(bounceScale, {
          toValue: 1,
          friction: 5,
          tension: 160,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.spring(badgeScale, {
          toValue: 1.4,
          friction: 4,
          tension: 240,
          useNativeDriver: true,
        }),
        Animated.spring(badgeScale, {
          toValue: 1,
          friction: 5,
          tension: 160,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(ringScale, {
        toValue: 2.1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(ringOpacity, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [badgeScale, bounceScale, ringOpacity, ringScale]);

  useEffect(() => {
    if (cartBounceTick > 0) {
      playCartPop();
    }
  }, [cartBounceTick, playCartPop]);

  useEffect(() => {
    if (cartCount > prevCountRef.current) {
      badgeScale.stopAnimation();
      Animated.sequence([
        Animated.spring(badgeScale, {
          toValue: 1.25,
          friction: 5,
          tension: 240,
          useNativeDriver: true,
        }),
        Animated.spring(badgeScale, {
          toValue: 1,
          friction: 6,
          tension: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
    prevCountRef.current = cartCount;
  }, [cartCount, badgeScale]);

  return (
    <View
      ref={iconWrapRef}
      collapsable={false}
      onLayout={measureTarget}
      style={styles.cartIconContainer}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.impactRing,
          {
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      <Animated.View style={{ transform: [{ scale: bounceScale }] }}>
        <ShoppingBag size={size - 2} color={color} />
      </Animated.View>
      {cartCount > 0 && (
        <Animated.View
          style={[styles.badge, { transform: [{ scale: badgeScale }] }]}
        >
          <Text style={styles.badgeText}>
            {cartCount > 9 ? '9+' : cartCount}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const renderHomeIcon = ({ color, size }: { color: string; size: number }) => (
  <Home size={size - 2} color={color} />
);

const renderMenuIcon = ({ color, size }: { color: string; size: number }) => (
  <UtensilsCrossed size={size - 2} color={color} />
);

const renderCartIcon = ({ color, size }: { color: string; size: number }) => (
  <CartTabIcon color={color} size={size} />
);

const renderProfileIcon = ({ color, size }: { color: string; size: number }) => (
  <User size={size - 2} color={color} />
);

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: 'Home',
          tabBarIcon: renderHomeIcon,
        }}
      />
      <Tab.Screen
        name="MenuTab"
        component={MenuScreen}
        options={{
          title: 'Menu',
          tabBarIcon: renderMenuIcon,
        }}
      />
      <Tab.Screen
        name="CartTab"
        component={CartScreen}
        options={{
          title: 'Cart',
          tabBarIcon: renderCartIcon,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          tabBarIcon: renderProfileIcon,
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 64,
    paddingTop: 6,
    paddingBottom: 8,
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  cartIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  impactRing: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: 'rgba(19, 110, 67, 0.14)',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: colors.white,
  },
});
