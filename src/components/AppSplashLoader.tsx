import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radius, shadow, spacing } from '../theme/theme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const BRAND_LOGO = require('../assets/brand-logo.png');

interface AppSplashLoaderProps {
  /** True once initial app bootstrap (or offline fallback) has resolved */
  isReady: boolean;
}

export function AppSplashLoader({ isReady }: AppSplashLoaderProps) {
  const [visible, setVisible] = useState(true);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);
  const [forceDismiss, setForceDismiss] = useState(false);
  const [exiting, setExiting] = useState(false);

  const containerOpacity = useRef(new Animated.Value(1)).current;
  const containerTranslateY = useRef(new Animated.Value(0)).current;

  const logoScale = useRef(new Animated.Value(0.68)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoBreath = useRef(new Animated.Value(1)).current;

  const ringScale = useRef(new Animated.Value(0.85)).current;
  const ringOpacity = useRef(new Animated.Value(0.35)).current;

  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(16)).current;

  const progress = useRef(new Animated.Value(0.08)).current;
  const loopsRef = useRef<Animated.CompositeAnimation[]>([]);

  useEffect(() => {
    // 1. Entrance animation
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(180),
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 450,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(textTranslateY, {
            toValue: 0,
            duration: 450,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.timing(progress, {
        toValue: 0.78,
        duration: 1150,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // 2. Gentle breathing & glow ring loops
    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(logoBreath, {
          toValue: 1.045,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(logoBreath, {
          toValue: 0.98,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const ringLoop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(ringScale, {
            toValue: 1.38,
            duration: 1500,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(ringScale, {
            toValue: 0.85,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(ringOpacity, {
            toValue: 0,
            duration: 1500,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(ringOpacity, {
            toValue: 0.35,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    breathLoop.start();
    ringLoop.start();
    loopsRef.current = [breathLoop, ringLoop];

    // Guarantee smooth minimum splash visibility (never flickers) and a safety timeout
    const minTimer = setTimeout(() => setMinTimeElapsed(true), 1200);
    const maxTimer = setTimeout(() => setForceDismiss(true), 3200);

    return () => {
      breathLoop.stop();
      ringLoop.stop();
      loopsRef.current = [];
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
    };
  }, [logoBreath, logoOpacity, logoScale, progress, ringOpacity, ringScale, textOpacity, textTranslateY]);

  useEffect(() => {
    const canExit = forceDismiss || (minTimeElapsed && isReady);
    if (!visible || exiting || !canExit) {
      return;
    }

    setExiting(true);
    loopsRef.current.forEach((loop) => loop.stop());

    // Finish bar to 100%, then glide the loader curtain cleanly upward
    Animated.sequence([
      Animated.timing(progress, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(containerTranslateY, {
          toValue: -SCREEN_HEIGHT * 0.14,
          duration: 460,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(containerOpacity, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start(() => {
      setVisible(false);
    });
  }, [
    visible,
    exiting,
    forceDismiss,
    minTimeElapsed,
    isReady,
    progress,
    containerTranslateY,
    containerOpacity,
  ]);

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents={exiting ? 'none' : 'auto'}
      style={[
        styles.overlay,
        {
          opacity: containerOpacity,
          transform: [{ translateY: containerTranslateY }],
        },
      ]}
    >
      <StatusBar barStyle="light-content" />

      {/* Ambient decorative background circles */}
      <View style={styles.glowOuter} />
      <View style={styles.glowInner} />

      <View style={styles.center}>
        <View style={styles.emblemWrap}>
          <Animated.View
            style={[
              styles.pulseRing,
              {
                opacity: ringOpacity,
                transform: [{ scale: ringScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.logoBadge,
              {
                opacity: logoOpacity,
                transform: [
                  { scale: Animated.multiply(logoScale, logoBreath) },
                ],
              },
            ]}
          >
            <Image
              source={BRAND_LOGO}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        <Animated.View
          style={[
            styles.brandBlock,
            {
              opacity: textOpacity,
              transform: [{ translateY: textTranslateY }],
            },
          ]}
        >
          <Text style={styles.brandWordmark}>iUMAMi</Text>
          <Text style={styles.tagline}>AUTHENTIC ASIAN FLAVORS • MALTA</Text>
        </Animated.View>

        <View style={styles.barTrack}>
          <Animated.View
            style={[
              styles.barFill,
              {
                transform: [
                  {
                    translateX: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-180, 0],
                    }),
                  },
                ],
              },
            ]}
          />
        </View>

        <Text style={styles.loadingHint}>Preparing fresh kitchens near you...</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9999,
    elevation: 50,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  glowOuter: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 210,
    backgroundColor: 'rgba(254, 243, 3, 0.06)',
  },
  glowInner: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(254, 243, 3, 0.08)',
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
  },
  emblemWrap: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  pulseRing: {
    position: 'absolute',
    width: 108,
    height: 108,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  logoBadge: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    ...shadow.floating,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  brandWordmark: {
    fontSize: 42,
    fontWeight: '900',
    color: colors.accent,
    letterSpacing: -1.2,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(254, 243, 3, 0.82)',
    letterSpacing: 2.2,
    marginTop: 6,
    textAlign: 'center',
  },
  barTrack: {
    width: 180,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: 'rgba(254, 243, 3, 0.18)',
    overflow: 'hidden',
  },
  barFill: {
    width: 180,
    height: '100%',
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  loadingHint: {
    marginTop: spacing.md,
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.72)',
    letterSpacing: 0.3,
  },
});
