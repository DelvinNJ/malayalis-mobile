import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Check, MapPin, Navigation, Plus, Trash2 } from 'lucide-react-native';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { EmptyState } from '../components/EmptyState';

export function AddressesScreen() {
  const navigation = useNavigation();
  const addresses = useAppStore((s) => s.addresses);
  const addAddress = useAppStore((s) => s.addAddress);
  const deleteAddress = useAppStore((s) => s.deleteAddress);
  const setPrimaryAddress = useAppStore((s) => s.setPrimaryAddress);

  const [modalVisible, setModalVisible] = useState(false);
  const [type, setType] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('Sliema');
  const [phone, setPhone] = useState('+356 ');

  const handleSave = () => {
    if (!line1.trim() || !city.trim() || phone.trim().length < 7) {
      Alert.alert('Missing Details', 'Please enter address line, city, and phone number.');
      return;
    }

    const res = addAddress({
      type,
      address_line_1: line1.trim(),
      city: city.trim(),
      phone: phone.trim(),
      latitude: 35.9122,
      longitude: 14.5042,
      is_primary: addresses.length === 0,
    });

    if (!res.ok) {
      Alert.alert('Limit Reached', res.message || 'Max 3 addresses allowed.');
      return;
    }

    setLine1('');
    setModalVisible(false);
  };

  return (
    <ScreenLayout
      title="Saved Addresses"
      subtitle={`${addresses.length} / 3 addresses saved`}
      onBack={() => navigation.goBack()}
      rightSlot={
        addresses.length < 3 ? (
          <TouchableOpacity
            onPress={() => setModalVisible(true)}
            style={styles.addBtn}
          >
            <Plus size={15} color={colors.white} />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        ) : null
      }
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        {addresses.length === 0 ? (
          <EmptyState
            icon={<MapPin size={30} color={colors.primary} />}
            title="No saved addresses"
            subtitle="Save up to 3 pinned Malta locations for faster checkout."
            actionLabel="Add Address"
            onAction={() => setModalVisible(true)}
          />
        ) : (
          addresses.map((addr) => (
            <View key={addr.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.typeWrap}>
                  <MapPin size={15} color={colors.primary} />
                  <Text style={styles.typeText}>{addr.type}</Text>
                  {addr.is_primary && (
                    <View style={styles.primaryBadge}>
                      <Text style={styles.primaryBadgeText}>PRIMARY</Text>
                    </View>
                  )}
                </View>
                <TouchableOpacity onPress={() => deleteAddress(addr.id)}>
                  <Trash2 size={16} color={colors.danger} />
                </TouchableOpacity>
              </View>

              <Text style={styles.line}>{addr.address_line_1}</Text>
              <Text style={styles.meta}>
                {addr.city} • {addr.phone}
              </Text>
              <Text style={styles.coords}>
                GPS Pin: {addr.latitude.toFixed(4)}, {addr.longitude.toFixed(4)}
              </Text>

              {!addr.is_primary && (
                <TouchableOpacity
                  onPress={() => setPrimaryAddress(addr.id)}
                  style={styles.setPrimaryBtn}
                >
                  <Check size={14} color={colors.primary} />
                  <Text style={styles.setPrimaryText}>Set as Primary</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Add Malta Delivery Address</Text>

            <View style={styles.mapPreview}>
              <Navigation size={20} color={colors.primary} />
              <Text style={styles.mapPreviewText}>
                Malta Map Pin Ready (35.9122, 14.5042)
              </Text>
              <Text style={styles.mapPreviewSub}>
                Native Google/Apple Maps picker connects in Section 6
              </Text>
            </View>

            <View style={styles.typeRow}>
              {(['Home', 'Work', 'Other'] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setType(t)}
                  style={[styles.typeChip, type === t && styles.typeChipActive]}
                >
                  <Text
                    style={[
                      styles.typeChipText,
                      type === t && styles.typeChipTextActive,
                    ]}
                  >
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              value={line1}
              onChangeText={setLine1}
              placeholder="Street address, flat / building name"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TextInput
              value={city}
              onChangeText={setCity}
              placeholder="Locality / City (e.g. Sliema, Valletta)"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Malta Phone (+356 ...)"
              placeholderTextColor={colors.muted}
              keyboardType="phone-pad"
              style={styles.input}
            />

            <View style={styles.actions}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSave} style={styles.saveBtn}>
                <Text style={styles.saveText}>Save Address</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.white,
  },
  scroll: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 5,
    ...shadow.card,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  typeText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.heading,
  },
  primaryBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  primaryBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: colors.primary,
  },
  line: {
    fontSize: 13,
    color: colors.heading,
    marginTop: 4,
  },
  meta: {
    fontSize: 12,
    color: colors.body,
  },
  coords: {
    fontSize: 11,
    color: colors.muted,
  },
  setPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
  },
  setPrimaryText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    padding: spacing.xl,
    gap: spacing.md,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.heading,
  },
  mapPreview: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
  },
  mapPreviewText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  mapPreviewSub: {
    fontSize: 11,
    color: colors.body,
  },
  typeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  typeChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  typeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.body,
  },
  typeChipTextActive: {
    color: colors.white,
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 46,
    fontSize: 13,
    color: colors.heading,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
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
  saveBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
  },
  saveText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
});
