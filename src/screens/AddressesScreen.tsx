import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Check,
  Edit3,
  LogIn,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { EmptyState } from '../components/EmptyState';
import {
  MapLocationPicker,
  StoreDeliveryZone,
} from '../components/MapLocationPicker';
import { Coordinates, GeocodedAddress } from '../services/locationService';
import { RootStackParamList } from '../navigation/types';
import { UserAddress } from '../types/models';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function AddressesScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const user = useAppStore((s) => s.user);
  const authToken = useAppStore((s) => s.authToken);
  const cartStore = useAppStore((s) => s.cartStore);
  const addresses = useAppStore((s) => s.addresses);
  const addressesLoading = useAppStore((s) => s.addressesLoading);
  const syncAddresses = useAppStore((s) => s.syncAddresses);
  const addAddress = useAppStore((s) => s.addAddress);
  const updateAddress = useAppStore((s) => s.updateAddress);
  const deleteAddress = useAppStore((s) => s.deleteAddress);
  const setPrimaryAddress = useAppStore((s) => s.setPrimaryAddress);

  const [modalVisible, setModalVisible] = useState(false);
  const [formSessionKey, setFormSessionKey] = useState(0);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingIsPrimary, setEditingIsPrimary] = useState(false);
  const [type, setType] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [city, setCity] = useState('');
  const [coordinate, setCoordinate] = useState<Coordinates | null>(null);
  const [phone, setPhone] = useState(user?.phone || '+356 ');
  const [saving, setSaving] = useState(false);
  const [isMapTouching, setIsMapTouching] = useState(false);

  useEffect(() => {
    if (authToken) {
      syncAddresses();
    }
  }, [authToken, syncAddresses]);

  const activeStoreZone = useMemo<StoreDeliveryZone | null>(() => {
    if (
      !cartStore ||
      cartStore.latitude === null ||
      cartStore.longitude === null
    ) {
      return null;
    }
    return {
      name: cartStore.name,
      latitude: cartStore.latitude,
      longitude: cartStore.longitude,
      radiusKm: cartStore.delivery_radius || 0,
    };
  }, [cartStore]);

  const openAddModal = () => {
    setEditingId(null);
    setEditingIsPrimary(addresses.length === 0);
    setType('Home');
    setLine1('');
    setLine2('');
    setPostalCode('');
    setCity('');
    setCoordinate(null);
    setPhone(user?.phone || '+356 ');
    setFormSessionKey((k) => k + 1);
    setModalVisible(true);
  };

  const openEditModal = (addr: UserAddress) => {
    setEditingId(addr.id);
    setEditingIsPrimary(addr.is_primary);
    setType(addr.type);
    setLine1(addr.address_line_1);
    setLine2(addr.address_line_2 || '');
    setPostalCode(addr.postal_code || '');
    setCity(addr.city);
    setCoordinate(
      addr.latitude !== 0 || addr.longitude !== 0
        ? { latitude: addr.latitude, longitude: addr.longitude }
        : null
    );
    setPhone(addr.phone);
    setFormSessionKey((k) => k + 1);
    setModalVisible(true);
  };

  const handleSelectLocation = useCallback(
    (coords: Coordinates, geocoded: GeocodedAddress | null) => {
      setCoordinate(coords);
      if (!geocoded) return;

      if (geocoded.addressLine1) {
        setLine1(geocoded.addressLine1);
      }
      if (geocoded.addressLine2) {
        setLine2(geocoded.addressLine2);
      }
      if (geocoded.city) {
        setCity(geocoded.city);
      }
      if (geocoded.postalCode) {
        setPostalCode(geocoded.postalCode);
      }
    },
    []
  );

  const confirmDelete = (addr: UserAddress) => {
    Alert.alert(
      'Delete Address',
      `Remove "${addr.type} — ${addr.address_line_1}" from your saved addresses?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteAddress(addr.id),
        },
      ]
    );
  };

  const handleSave = async () => {
    if (!coordinate) {
      Alert.alert(
        'Pin Required',
        'Please tap on the map, search an address, or press Current to select your delivery location.'
      );
      return;
    }

    if (!line1.trim() || !city.trim() || phone.trim().length < 7) {
      Alert.alert(
        'Missing Details',
        'Please enter street address, city / locality, and a valid phone number.'
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type,
        address_line_1: line1.trim(),
        address_line_2: line2.trim() || undefined,
        city: city.trim(),
        postal_code: postalCode.trim() || undefined,
        phone: phone.trim(),
        latitude: coordinate.latitude,
        longitude: coordinate.longitude,
        is_primary: editingIsPrimary,
      };

      const res =
        editingId !== null
          ? await updateAddress(editingId, payload)
          : await addAddress(payload);

      if (!res.ok) {
        Alert.alert('Could Not Save', res.message || 'Max 3 addresses allowed.');
        return;
      }

      setModalVisible(false);
    } finally {
      setSaving(false);
    }
  };

  if (!authToken) {
    return (
      <ScreenLayout
        title="Saved Addresses"
        subtitle="Pin delivery locations via map or GPS"
        onBack={() => navigation.goBack()}
      >
        <EmptyState
          icon={<LogIn size={30} color={colors.primary} />}
          title="Sign in to manage addresses"
          subtitle="Sign in with your Google account to save up to 3 delivery locations."
          actionLabel="Continue with Google"
          onAction={() => navigation.navigate('Auth')}
        />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout
      title="Saved Addresses"
      subtitle={`${addresses.length} / 3 addresses saved`}
      onBack={() => navigation.goBack()}
      rightSlot={
        addresses.length < 3 ? (
          <TouchableOpacity onPress={openAddModal} style={styles.addBtn}>
            <Plus size={15} color={colors.white} />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        ) : null
      }
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={addressesLoading}
            onRefresh={syncAddresses}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {addresses.length === 0 ? (
          <EmptyState
            icon={<MapPin size={30} color={colors.primary} />}
            title="No saved addresses"
            subtitle="Pin your location on the map or use your current GPS location for accurate delivery."
            actionLabel="Add Address on Map"
            onAction={openAddModal}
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
                <View style={styles.cardIcons}>
                  <TouchableOpacity
                    onPress={() => openEditModal(addr)}
                    hitSlop={8}
                  >
                    <Edit3 size={16} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => confirmDelete(addr)}
                    hitSlop={8}
                  >
                    <Trash2 size={16} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.line}>
                {addr.address_line_1}
                {addr.address_line_2 ? `, ${addr.address_line_2}` : ''}
              </Text>
              <Text style={styles.meta}>
                {addr.city}
                {addr.postal_code ? ` (${addr.postal_code})` : ''} • {addr.phone}
              </Text>
              <Text style={styles.coords}>
                GPS Pin: {addr.latitude.toFixed(5)}, {addr.longitude.toFixed(5)}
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
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={[
              styles.modalHeader,
              { paddingTop: Math.max(insets.top, spacing.md) },
            ]}
          >
            <View style={styles.modalHeaderText}>
              <Text style={styles.sheetTitle}>
                {editingId !== null
                  ? 'Edit Delivery Address'
                  : 'Add Delivery Address'}
              </Text>
              <Text style={styles.sheetSub}>
                Pin on the map or use your current GPS location
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setModalVisible(false)}
              style={styles.closeBtn}
              hitSlop={8}
            >
              <X size={18} color={colors.heading} />
            </TouchableOpacity>
          </View>

          <ScrollView
            scrollEnabled={!isMapTouching}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalScroll}
          >
            {modalVisible && (
              <MapLocationPicker
                key={formSessionKey}
                coordinate={coordinate}
                onSelectLocation={handleSelectLocation}
                storeZone={activeStoreZone}
                height={250}
                onMapTouchChange={setIsMapTouching}
              />
            )}

            <View style={styles.formSection}>
              <Text style={styles.fieldLabel}>SAVE AS</Text>
              <View style={styles.typeRow}>
                {(['Home', 'Work', 'Other'] as const).map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setType(t)}
                    style={[
                      styles.typeChip,
                      type === t && styles.typeChipActive,
                    ]}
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

              <Text style={styles.fieldLabel}>
                STREET ADDRESS / FLAT / BUILDING *
              </Text>
              <TextInput
                value={line1}
                onChangeText={setLine1}
                placeholder="e.g. Apt 4, 2nd Floor, Tower Road"
                placeholderTextColor={colors.muted}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>
                AREA / LANDMARK (OPTIONAL)
              </Text>
              <TextInput
                value={line2}
                onChangeText={setLine2}
                placeholder="e.g. Near Independence Garden"
                placeholderTextColor={colors.muted}
                style={styles.input}
              />

              <View style={styles.twoCol}>
                <View style={styles.flex}>
                  <Text style={styles.fieldLabel}>CITY / LOCALITY *</Text>
                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    placeholder="Auto-filled from map"
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                  />
                </View>
                <View style={styles.postcodeCol}>
                  <Text style={styles.fieldLabel}>POSTCODE</Text>
                  <TextInput
                    value={postalCode}
                    onChangeText={setPostalCode}
                    placeholder="SLM 1601"
                    placeholderTextColor={colors.muted}
                    autoCapitalize="characters"
                    style={styles.input}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>CONTACT PHONE *</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="+356 XXXX XXXX"
                placeholderTextColor={colors.muted}
                keyboardType="phone-pad"
                style={styles.input}
              />
            </View>
          </ScrollView>

          <View
            style={[
              styles.modalFooter,
              { paddingBottom: Math.max(insets.bottom, spacing.md) },
            ]}
          >
            <TouchableOpacity
              onPress={() => setModalVisible(false)}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              style={[styles.saveBtn, !coordinate && styles.saveBtnHint]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.saveText}>
                  {editingId !== null ? 'Update Address' : 'Save Address'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
  cardIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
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
  modalRoot: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  modalHeaderText: {
    flex: 1,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.heading,
  },
  sheetSub: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  formSection: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    ...shadow.card,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.muted,
    letterSpacing: 0.7,
    marginTop: 4,
  },
  typeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  typeChip: {
    flex: 1,
    paddingVertical: 10,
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
  twoCol: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  postcodeCol: {
    width: 118,
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 45,
    fontSize: 13,
    color: colors.heading,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...shadow.floating,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.body,
  },
  saveBtn: {
    flex: 2,
    paddingVertical: 13,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnHint: {
    opacity: 0.75,
  },
  saveText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
});
