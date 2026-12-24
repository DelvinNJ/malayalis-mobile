import React from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Croissant,
  ShoppingBasket,
  Sparkles,
  Utensils,
} from 'lucide-react-native';
import { StoreType } from '../types/models';
import { colors, radius, spacing } from '../theme/theme';

interface StoreTypeBarProps {
  storeTypes: StoreType[];
  activeId: number | null;
  onSelect: (id: number) => void;
}

const guessIcon = (type: StoreType): StoreType['icon'] => {
  if (type.icon) return type.icon;
  const lower = type.name.toLowerCase();
  if (lower.includes('grocer') || lower.includes('mart') || lower.includes('super')) {
    return 'shopping-basket';
  }
  if (lower.includes('bake') || lower.includes('cake') || lower.includes('sweet')) {
    return 'croissant';
  }
  if (lower.includes('food') || lower.includes('restaur') || lower.includes('kitchen')) {
    return 'utensils';
  }
  return 'sparkles';
};

const renderIcon = (type: StoreType, active: boolean) => {
  const color = active ? colors.secondary : colors.primary;
  switch (guessIcon(type)) {
    case 'utensils':
      return <Utensils size={16} color={color} />;
    case 'shopping-basket':
      return <ShoppingBasket size={16} color={color} />;
    case 'croissant':
      return <Croissant size={16} color={color} />;
    default:
      return <Sparkles size={16} color={color} />;
  }
};

export function StoreTypeBar({
  storeTypes,
  activeId,
  onSelect,
}: StoreTypeBarProps) {
  if (storeTypes.length === 0) {
    return null;
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {storeTypes.map((type) => {
        const active = type.id === activeId;
        return (
          <TouchableOpacity
            key={type.id}
            activeOpacity={0.85}
            onPress={() => onSelect(type.id)}
            style={[styles.pill, active && styles.pillActive]}
          >
            <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
              {type.image_url ? (
                <Image
                  source={{ uri: type.image_url }}
                  style={styles.thumb}
                />
              ) : (
                renderIcon(type, active)
              )}
            </View>
            <Text style={[styles.label, active && styles.labelActive]}>
              {type.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 14,
    gap: 8,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.accent,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  labelActive: {
    color: colors.white,
  },
});
