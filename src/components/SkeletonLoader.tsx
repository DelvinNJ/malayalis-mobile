import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radius, spacing } from '../theme/theme';

interface SkeletonBoxProps {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBox({
  width = '100%',
  height,
  borderRadius = radius.md,
  style,
}: SkeletonBoxProps) {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.95,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        styles.bone,
        {
          width,
          height,
          borderRadius,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}

export function HomeSkeleton() {
  return (
    <View style={styles.homeWrap}>
      {/* Stacked Spotlight Banner Skeleton */}
      <View style={styles.adBoneWrap}>
        <SkeletonBox width="44%" height={16} borderRadius={radius.sm} />
        <View style={styles.adCardBone}>
          <SkeletonBox height={142} borderRadius={radius.md} />
          <SkeletonBox width="38%" height={14} borderRadius={radius.full} style={styles.mt10} />
          <SkeletonBox width="78%" height={16} borderRadius={radius.sm} style={styles.mt6} />
          <View style={styles.adFooterBone}>
            <SkeletonBox width="30%" height={18} borderRadius={radius.sm} />
            <SkeletonBox width="34%" height={32} borderRadius={radius.md} />
          </View>
        </View>
      </View>

      {/* Popular Stores Row Skeleton */}
      <View style={styles.sectionBlock}>
        <SkeletonBox width="52%" height={18} borderRadius={radius.sm} />
        <SkeletonBox
          width="36%"
          height={12}
          borderRadius={radius.sm}
          style={styles.mt6}
        />
        <View style={styles.horizontalRow}>
          <View style={styles.storeCardBone}>
            <SkeletonBox height={110} borderRadius={radius.md} />
            <SkeletonBox
              width="75%"
              height={14}
              borderRadius={radius.sm}
              style={styles.mt10}
            />
            <SkeletonBox
              width="55%"
              height={11}
              borderRadius={radius.sm}
              style={styles.mt6}
            />
          </View>
          <View style={styles.storeCardBone}>
            <SkeletonBox height={110} borderRadius={radius.md} />
            <SkeletonBox
              width="70%"
              height={14}
              borderRadius={radius.sm}
              style={styles.mt10}
            />
            <SkeletonBox
              width="48%"
              height={11}
              borderRadius={radius.sm}
              style={styles.mt6}
            />
          </View>
        </View>
      </View>

      {/* Weekly Bestsellers 2-Column Grid Skeleton */}
      <View style={styles.sectionBlock}>
        <SkeletonBox width="48%" height={18} borderRadius={radius.sm} />
        <ProductGridSkeleton rows={2} padded={false} />
      </View>
    </View>
  );
}

export function ProductGridSkeleton({
  rows = 3,
  padded = true,
}: {
  rows?: number;
  padded?: boolean;
}) {
  return (
    <View style={[styles.gridWrap, padded && styles.gridPadded]}>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <View key={rowIdx} style={styles.gridRow}>
          {[0, 1].map((col) => (
            <View key={col} style={styles.productBoneCard}>
              <SkeletonBox height={118} borderRadius={radius.md} />
              <View style={styles.productBoneBody}>
                <SkeletonBox width="55%" height={10} borderRadius={radius.sm} />
                <SkeletonBox
                  width="88%"
                  height={14}
                  borderRadius={radius.sm}
                  style={styles.mt6}
                />
                <View style={styles.productBoneFooter}>
                  <SkeletonBox width="40%" height={16} borderRadius={radius.sm} />
                  <SkeletonBox width={34} height={34} borderRadius={radius.md} />
                </View>
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export function StoreListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.storeListWrap}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.storeFullBone}>
          <SkeletonBox height={118} borderRadius={radius.md} />
          <View style={styles.storeFullBody}>
            <SkeletonBox width="62%" height={16} borderRadius={radius.sm} />
            <SkeletonBox
              width="78%"
              height={12}
              borderRadius={radius.sm}
              style={styles.mt8}
            />
            <View style={styles.storeFullFooter}>
              <SkeletonBox width="30%" height={11} borderRadius={radius.sm} />
              <SkeletonBox width="38%" height={11} borderRadius={radius.sm} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

export function StoreDetailSkeleton() {
  return (
    <View style={styles.detailWrap}>
      <SkeletonBox height={175} borderRadius={0} />
      <View style={styles.storeDetailInfoBone}>
        <SkeletonBox width="72%" height={14} borderRadius={radius.sm} />
        <SkeletonBox
          width="58%"
          height={13}
          borderRadius={radius.sm}
          style={styles.mt10}
        />
        <SkeletonBox
          width="46%"
          height={13}
          borderRadius={radius.sm}
          style={styles.mt10}
        />
      </View>
      <ProductGridSkeleton rows={2} padded />
    </View>
  );
}

export function ProductDetailSkeleton() {
  return (
    <View style={styles.detailWrap}>
      <SkeletonBox height={250} borderRadius={0} />
      <View style={styles.detailBody}>
        <View style={styles.detailTopRow}>
          <SkeletonBox width={110} height={24} borderRadius={radius.full} />
          <SkeletonBox width={62} height={18} borderRadius={radius.full} />
        </View>
        <SkeletonBox
          width="78%"
          height={24}
          borderRadius={radius.sm}
          style={{ marginTop: spacing.md }}
        />
        <SkeletonBox
          width="32%"
          height={26}
          borderRadius={radius.sm}
          style={{ marginTop: spacing.md }}
        />
        <SkeletonBox
          width="100%"
          height={54}
          borderRadius={radius.md}
          style={{ marginTop: spacing.xl }}
        />
        <SkeletonBox
          width="100%"
          height={54}
          borderRadius={radius.md}
          style={{ marginTop: spacing.sm }}
        />
        <SkeletonBox
          width="100%"
          height={86}
          borderRadius={radius.md}
          style={{ marginTop: spacing.xl }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bone: {
    backgroundColor: '#E2E8F0',
  },
  homeWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.xl,
  },
  sectionBlock: {
    gap: spacing.sm,
  },
  horizontalRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  storeCardBone: {
    width: 230,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gridWrap: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  gridPadded: {
    paddingHorizontal: spacing.lg,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  productBoneCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  productBoneBody: {
    padding: spacing.md,
  },
  productBoneFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  detailWrap: {
    flex: 1,
  },
  detailBody: {
    padding: spacing.lg,
  },
  detailTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  storeListWrap: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  storeFullBone: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  storeFullBody: {
    padding: spacing.md,
  },
  storeFullFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceAlt,
  },
  storeDetailInfoBone: {
    margin: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  adBoneWrap: {
    gap: spacing.sm,
  },
  adCardBone: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  adFooterBone: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  mt6: { marginTop: 6 },
  mt8: { marginTop: 8 },
  mt10: { marginTop: 10 },
});
