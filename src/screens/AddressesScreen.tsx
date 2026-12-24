import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Check,
  Edit3,
  LogIn,
  MapPin,
  Navigation,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { EmptyState } from '../components/EmptyState';
import { RootStackParamList } from '../navigation/types';
import { UserAddress } from '../types/models';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const MALTA_LOCALITIES = [
  { name: 'Sliema', lat: 35.9122, lng: 14.5042 },
  { name: 'Valletta', lat: 35.8989, lng: 14.5146 },
  { name: "St Julian's", lat: 35.9184, lng: 14.4894 },
  { name: 'Msida', lat: 35.8958, lng: 14.4869 },
  { name: 'Birkirkara', lat: 35.8972, lng: 14.4611 },
  { name: 'Mosta', lat: 35.9092, lng: 14.4256 },
  { name: 'Qawra', lat: 35.9544, lng: 14.4167 },
  { name: 'Mellieha', lat: 35.9564, lng: 14.3622 },
  { name: 'Marsaskala', lat: 35.8625, lng: 14.567 },
];

export function AddressesScreen() {
  const navigation = useNavigation<Nav>();
  const user = useAppStore((s) => s.user);
  const authToken = useAppStore((s) => s.authToken);
  const addresses = useAppStore((s) => s.addresses);
  const addressesLoading = useAppStore((s) => s.addressesLoading);
  const syncAddresses = useAppStore((s) => s.syncAddresses);
  const addAddress = useAppStore((s) => s.addAddress);
  const updateAddress = useAppStore((s) => s.updateAddress);
  const deleteAddress = useAppStore((s) => s.deleteAddress);
  const setPrimaryAddress = useAppStore((s) => s.setPrimaryAddress);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingIsPrimary, setEditingIsPrimary] = useState(false);
  const [type, setType] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [line1, setLine1] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [city, setCity] = useState(MALTA_LOCALITIES[0].name);
  const [lat, setLat] = useState(MALTA_LOCALITIES[0].lat);
  const [lng, setLng] = useState(MALTA_LOCALITIES[0].lng);
  const [phone, setPhone] = useState(user?.phone || '+356 ');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (authToken) {
      syncAddresses();
    }
  }, [authToken, syncAddresses]);

  const openAddModal = () => {
    setEditingId(null);
    setEditingIsPrimary(addresses.length === 0);
    setType('Home');
    setLine1('');
    setPostalCode('');
    setCity(MALTA_LOCALITIES[0].name);
    setLat(MALTA_LOCALITIES[0].lat);
    setLng(MALTA_LOCALITIES[0].lng);
    setPhone(user?.phone || '+356 ');
    setModalVisible(true);
  };

  const openEditModal = (addr: UserAddress) => {
    setEditingId(addr.id);
    setEditingIsPrimary(addr.is_primary);
    setType(addr.type);
    setLine1(addr.address_line_1);
    setPostalCode(addr.postal_code || '');
    setCity(addr.city);
    setLat(addr.latitude);
    setLng(addr.longitude);
    setPhone(addr.phone);
    setModalVisible(true);
  };

  const selectLocality = (loc: (typeof MALTA_LOCALITIES)[number]) => {
    setCity(loc.name);
    setLat(loc.lat);
    setLng(loc.lng);
  };

  const handleSave = async () => {
    if (!line1.trim() || !city.trim() || phone.trim().length < 7) {
      Alert.alert(
        'Missing Details',
        'Please enter street address, locality, and a valid Malta phone number.'
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type,
        address_line_1: line1.trim(),
        city: city.trim(),
        postal_code: postalCode.trim() || undefined,
        phone: phone.trim(),
        latitude: lat,
        longitude: lng,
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
        subtitle="Manage Malta delivery locations"
        onBack={() => navigation.goBack()}
      >
        <EmptyState
          icon={<LogIn size={30} color={colors.primary} />}
          title="Sign in to manage addresses"
          subtitle="Sign in with your Google account to save up to 3 Malta delivery locations."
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
            subtitle="Save up to 3 pinned Malta locations for faster checkout."
            actionLabel="Add Address"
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
                    onPress={() => deleteAddress(addr.id)}
                    hitSlop={8}
                  >
                    <Trash2 size={16} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.line}>{addr.address_line_1}</Text>
              <Text style={styles.meta}>
                {addr.city}
                {addr.postal_code ? ` (${addr.postal_code})` : ''} • {addr.phone}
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
            <Text style={styles.sheetTitle}>
              {editingId !== null
                ? 'Edit Delivery Address'
                : 'Add Malta Delivery Address'}
            </Text>

            <View style={styles.mapPreview}>
              <Navigation size={18} color={colors.primary} />
              <Text style={styles.mapPreviewText}>
                {city} Pin ({lat.toFixed(4)}, {lng.toFixed(4)})
              </Text>
              <Text style={styles.mapPreviewSub}>
                Select a Malta locality below for accurate delivery radius check
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.localityRow}
            >
              {MALTA_LOCALITIES.map((loc) => {
                const active = city === loc.name;
                return (
                  <TouchableOpacity
                    key={loc.name}
                    onPress={() => selectLocality(loc)}
                    style={[
                      styles.localityChip,
                      active && styles.localityChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.localityText,
                        active && styles.localityTextActive,
                      ]}
                    >
                      {loc.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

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
            <View style={styles.twoCol}>
              <TextInput
                value={city}
                onChangeText={setCity}
                placeholder="Locality / City"
                placeholderTextColor={colors.muted}
                style={[styles.input, styles.flex]}
              />
              <TextInput
                value={postalCode}
                onChangeText={setPostalCode}
                placeholder="Postcode"
                placeholderTextColor={colors.muted}
                autoCapitalize="characters"
                style={[styles.input, styles.postcodeInput]}
              />
            </View>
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
              <TouchableOpacity
                onPress={handleSave}
                disabled={saving}
                style={styles.saveBtn}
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
          </View>
        </View>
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
    gap: 3,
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
    textAlign: 'center',
  },
  localityRow: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  localityChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  localityChipActive: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  localityText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.body,
  },
  localityTextActive: {
    color: colors.accent,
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
  twoCol: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  postcodeInput: {
    width: 110,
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
