import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, spacing } from '../theme/theme';

export function SingleStoreConflictModal() {
  const pendingConflict = useAppStore((s) => s.pendingConflict);
  const resolveConflictAndAdd = useAppStore((s) => s.resolveConflictAndAdd);
  const dismissConflict = useAppStore((s) => s.dismissConflict);

  if (!pendingConflict) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismissConflict}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <AlertTriangle size={26} color={colors.warning} />
          </View>
          <Text style={styles.title}>Start a New Basket?</Text>
          <Text style={styles.body}>
            Your cart currently has items from{' '}
            <Text style={styles.bold}>{pendingConflict.currentStoreName}</Text>.
            You can only order from one store at a time. Clear your cart to add{' '}
            <Text style={styles.bold}>{pendingConflict.product.name}</Text> from{' '}
            <Text style={styles.bold}>{pendingConflict.newStoreName}</Text>?
          </Text>

          <View style={styles.actions}>
            <TouchableOpacity
              onPress={dismissConflict}
              style={styles.cancelBtn}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelText}>Keep Current</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={resolveConflictAndAdd}
              style={styles.confirmBtn}
              activeOpacity={0.85}
            >
              <Text style={styles.confirmText}>Clear & Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: radius.full,
    backgroundColor: colors.warningSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.heading,
    textAlign: 'center',
  },
  body: {
    fontSize: 13,
    color: colors.body,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: spacing.sm,
  },
  bold: {
    fontWeight: '800',
    color: colors.heading,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.body,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  confirmText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
});
