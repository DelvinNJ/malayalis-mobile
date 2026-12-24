import React from 'react';
import {
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { AdBanner } from '../types/models';
import { colors, radius, shadow, spacing } from '../theme/theme';

const CARD_WIDTH = Dimensions.get('window').width - spacing.lg * 2 - 20;
const BANNER_PALETTE = ['#136E43', '#1A1A1A', '#0E5232'];

interface AdBannerCarouselProps {
  banners: AdBanner[];
  onPressBanner: (banner: AdBanner) => void;
}

export function AdBannerCarousel({
  banners,
  onPressBanner,
}: AdBannerCarouselProps) {
  if (banners.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={CARD_WIDTH + spacing.md}
      decelerationRate="fast"
      contentContainerStyle={styles.container}
    >
      {banners.map((banner, index) => {
        const bgColor =
          banner.bg_color || BANNER_PALETTE[index % BANNER_PALETTE.length];
        const subtitle =
          banner.subtitle || banner.description || banner.store_name || '';

        return (
          <TouchableOpacity
            key={banner.id}
            activeOpacity={0.92}
            onPress={() => onPressBanner(banner)}
            style={[styles.card, { backgroundColor: bgColor }]}
          >
            <View style={styles.textCol}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{banner.offer_text}</Text>
              </View>
              <Text style={styles.title} numberOfLines={2}>
                {banner.title}
              </Text>
              {subtitle.length > 0 && (
                <Text style={styles.subtitle} numberOfLines={2}>
                  {subtitle}
                </Text>
              )}
              <View style={styles.ctaRow}>
                <Text style={styles.ctaText}>Order Now</Text>
                <ArrowRight size={14} color={colors.accent} />
              </View>
            </View>
            <Image source={{ uri: banner.image_url }} style={styles.image} />
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: radius.xl,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    ...shadow.floating,
  },
  textCol: {
    flex: 1,
    paddingRight: spacing.md,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
    marginBottom: spacing.sm,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.secondary,
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.white,
    lineHeight: 22,
  },
  subtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.82)',
    marginTop: 4,
    lineHeight: 16,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.md,
  },
  ctaText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.accent,
  },
  image: {
    width: 96,
    height: 96,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
});
