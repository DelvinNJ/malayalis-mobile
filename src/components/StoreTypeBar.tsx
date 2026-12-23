import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
  activeId: number;
  onSelect: (id: number) => void;
}

const renderIcon = (icon: StoreType['icon'], active: boolean) => {
  const color = active ? colors.secondary : colors.primary;
  switch (icon) {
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
              {renderIcon(type.icon, active)}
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
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.heading,
  },
  labelActive: {
    color: colors.white,
  },
});
