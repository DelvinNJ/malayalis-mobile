import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bell,
  CheckCircle2,
  ChevronRight,
  Edit3,
  FileText,
  HelpCircle,
  Info,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Package,
  Shield,
  Ticket,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react-native';
import {
  deleteCustomerAccount,
  subscribeNewsletter,
  updateCustomerProfile,
} from '../api/contentApi';
import { APP_INFO, APP_VERSION_LABEL } from '../config/appInfo';
import { ACTIVE_ENV, ENV_CONFIG } from '../config/env';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const user = useAppStore((s) => s.user);
  const authToken = useAppStore((s) => s.authToken);
  const apiStatus = useAppStore((s) => s.apiStatus);
  const apiVersion = useAppStore((s) => s.apiVersion);
  const accountStats = useAppStore((s) => s.accountStats);
  const refreshMe = useAppStore((s) => s.refreshMe);
  const orders = useAppStore((s) => s.orders);
  const addresses = useAppStore((s) => s.addresses);
  const pushAlertsEnabled = useAppStore((s) => s.pushAlertsEnabled);
  const togglePushAlerts = useAppStore((s) => s.togglePushAlerts);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const signOut = useAppStore((s) => s.signOut);
  const deleteAccount = useAppStore((s) => s.deleteAccount);

  const [refreshing, setRefreshing] = useState(false);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState(user?.email ?? '');
  const [newsletterBusy, setNewsletterBusy] = useState(false);
  const [newsletterFeedback, setNewsletterFeedback] = useState<string | null>(
    null
  );

  // Edit profile modal state
  const [editVisible, setEditVisible] = useState(false);
  const [editName, setEditName] = useState(user?.name ?? '');
  const [editPhone, setEditPhone] = useState(user?.phone ?? '');
  const [editPromo, setEditPromo] = useState(user?.promo_emails_enabled ?? true);
  const [savingProfile, setSavingProfile] = useState(false);

  const totalOrdersCount = accountStats?.orders_count ?? orders.length;
  const inProgressCount =
    accountStats?.active_orders_count ??
    orders.filter((o) =>
      ['pending', 'processing', 'ready_for_pickup', 'picked_up'].includes(
        o.status
      )
    ).length;
  const deliveredCount =
    accountStats?.delivered_orders_count ??
    orders.filter((o) => o.status === 'delivered').length;
  const addressesCount = accountStats?.addresses_count ?? addresses.length;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshMe();
    } finally {
      setRefreshing(false);
    }
  };

  const openEditModal = () => {
    if (!user) return;
    setEditName(user.name);
    setEditPhone(user.phone);
    setEditPromo(user.promo_emails_enabled);
    setEditVisible(true);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('Name Required', 'Please enter your display name.');
      return;
    }

    setSavingProfile(true);
    try {
      if (authToken) {
        const res = await updateCustomerProfile({
          name: editName.trim(),
          phone: editPhone.trim() || null,
          promo_emails_enabled: editPromo,
        });
        updateProfile(
          res.data.name,
          res.data.promo_emails_enabled,
          res.data.phone
        );
        setEditVisible(false);
        Alert.alert('Saved', res.message || 'Profile updated successfully.');
      } else {
        updateProfile(editName.trim(), editPromo, editPhone.trim());
        setEditVisible(false);
      }
    } catch (err: any) {
      Alert.alert(
        'Update Failed',
        err?.response?.data?.message || 'Could not update your profile.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubscribeNewsletter = async () => {
    const trimmed = newsletterEmail.trim();
    if (!trimmed) {
      Alert.alert('Email Required', 'Please enter your email address.');
      return;
    }

    setNewsletterBusy(true);
    setNewsletterFeedback(null);
    try {
      const res = await subscribeNewsletter(trimmed);
      setNewsletterFeedback(res.message);
    } catch (err: any) {
      const firstErr = err?.response?.data?.errors?.email?.[0];
      Alert.alert(
        'Subscription Failed',
        firstErr ||
          err?.response?.data?.message ||
          'Could not connect to the iUMAMi server.'
      );
    } finally {
      setNewsletterBusy(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out?', 'You will need to sign in with Google again to place orders.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          signOut();
        },
      },
    ]);
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Delete Account?',
      'This will deactivate your account and sign you out on all devices. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (authToken) {
              try {
                await deleteCustomerAccount();
              } catch (err: any) {
                Alert.alert(
                  'Could Not Delete Account',
                  err?.response?.data?.message ||
                    'Please try again in a moment.'
                );
                return;
              }
            }
            await deleteAccount();
          },
        },
      ]
    );
  };

  const MenuRow = ({
    icon,
    label,
    subtitle,
    onPress,
    danger = false,
  }: {
    icon: React.ReactNode;
    label: string;
    subtitle?: string;
    onPress: () => void;
    danger?: boolean;
  }) => (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      style={styles.menuRow}
    >
      <View
        style={[
          styles.menuIconWrap,
          danger && { backgroundColor: colors.dangerSoft },
        ]}
      >
        {icon}
      </View>
      <View style={styles.flex}>
        <Text style={[styles.menuLabel, danger && { color: colors.danger }]}>
          {label}
        </Text>
        {subtitle ? <Text style={styles.menuSub}>{subtitle}</Text> : null}
      </View>
      <ChevronRight size={17} color={colors.muted} />
    </TouchableOpacity>
  );

  return (
    <ScreenLayout
      title="My Account"
      subtitle="Orders, addresses & app preferences"
      headerVariant="brand"
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* User Profile / Guest Sign-In Card */}
        {user ? (
          <View style={styles.profileCard}>
            {user.avatar_url ? (
              <Image
                source={{ uri: user.avatar_url }}
                style={styles.avatarImage}
              />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user.name
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.flex}>
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
              <Text style={styles.userPhone}>{user.phone || 'Add phone'}</Text>
            </View>
            <TouchableOpacity
              onPress={openEditModal}
              style={styles.editBtn}
              accessibilityLabel="Edit profile"
            >
              <Edit3 size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.guestCard}>
            <View style={styles.guestIcon}>
              <UserIcon size={26} color={colors.primary} />
            </View>
            <Text style={styles.guestTitle}>Sign in to iUMAMi</Text>
            <Text style={styles.guestSub}>
              Save Malta addresses, track orders live, and unlock promo coupons.
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Auth')}
              style={styles.signInBtn}
            >
              <LogIn size={16} color={colors.white} />
              <Text style={styles.signInBtnText}>Continue with Google</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Stats */}
        {user && (
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{totalOrdersCount}</Text>
              <Text style={styles.statLabel}>Orders</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statNum, { color: colors.warning }]}>
                {inProgressCount}
              </Text>
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statNum, { color: colors.success }]}>
                {deliveredCount}
              </Text>
              <Text style={styles.statLabel}>Delivered</Text>
            </View>
          </View>
        )}

        {/* Push Notifications Card */}
        {user && (
          <View style={styles.pushCard}>
            <View style={styles.menuIconWrap}>
              <Bell size={18} color={colors.primary} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.menuLabel}>Order Push Alerts</Text>
              <Text style={styles.menuSub}>
                Get notified on lock screen when accepted, picked up, or delivered
              </Text>
            </View>
            <Switch
              value={pushAlertsEnabled}
              onValueChange={async (nextVal) => {
                const enabled = await togglePushAlerts();
                if (nextVal && !enabled) {
                  Alert.alert(
                    'Notifications Disabled',
                    'Please allow Notifications for iUMAMi in Android App Settings to receive live order alerts.'
                  );
                }
              }}
              trackColor={{ false: colors.border, true: colors.primaryBorder }}
              thumbColor={pushAlertsEnabled ? colors.primary : colors.muted}
            />
          </View>
        )}

        {/* Customer Links */}
        {user && (
          <View style={styles.groupCard}>
            <MenuRow
              icon={<Package size={18} color={colors.primary} />}
              label="My Orders"
              subtitle={`${totalOrdersCount} orders placed`}
              onPress={() => navigation.navigate('Orders')}
            />
            <View style={styles.sep} />
            <MenuRow
              icon={<MapPin size={18} color={colors.primary} />}
              label="Saved Addresses"
              subtitle={`${addressesCount} / 3 Malta locations`}
              onPress={() => navigation.navigate('Addresses')}
            />
            <View style={styles.sep} />
            <MenuRow
              icon={<Ticket size={18} color={colors.primary} />}
              label="Offers & Coupons"
              subtitle="Browse active discount codes"
              onPress={() => navigation.navigate('Coupons')}
            />
          </View>
        )}

        {/* Live Newsletter Subscription Card */}
        <View style={styles.newsletterCard}>
          <View style={styles.newsletterHeader}>
            <Mail size={17} color={colors.primary} />
            <Text style={styles.newsletterTitle}>
              Malta Deals & Weekly Menu Alerts
            </Text>
          </View>
          <Text style={styles.newsletterSub}>
            Subscribe for fresh offers and partner launches across Malta.
          </Text>
          <View style={styles.newsletterRow}>
            <TextInput
              value={newsletterEmail}
              onChangeText={setNewsletterEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.newsletterInput}
            />
            <TouchableOpacity
              onPress={handleSubscribeNewsletter}
              disabled={newsletterBusy}
              style={styles.newsletterBtn}
            >
              {newsletterBusy ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.newsletterBtnText}>Join</Text>
              )}
            </TouchableOpacity>
          </View>
          {newsletterFeedback && (
            <View style={styles.newsletterFeedbackRow}>
              <CheckCircle2 size={14} color={colors.success} />
              <Text style={styles.newsletterFeedbackText}>
                {newsletterFeedback}
              </Text>
            </View>
          )}
        </View>

        {/* Public Info & Legal */}
        <View style={styles.groupCard}>
          <MenuRow
            icon={<Info size={18} color={colors.body} />}
            label="About iUMAMi"
            onPress={() => navigation.navigate('Cms', { slug: 'about-us' })}
          />
          <View style={styles.sep} />
          <MenuRow
            icon={<HelpCircle size={18} color={colors.body} />}
            label="Contact & Support"
            onPress={() => navigation.navigate('Cms', { slug: 'contact-us' })}
          />
          <View style={styles.sep} />
          <MenuRow
            icon={<FileText size={18} color={colors.body} />}
            label="Terms & Conditions"
            onPress={() =>
              navigation.navigate('Cms', { slug: 'terms-and-conditions' })
            }
          />
          <View style={styles.sep} />
          <MenuRow
            icon={<Shield size={18} color={colors.body} />}
            label="Privacy Policy"
            onPress={() =>
              navigation.navigate('Cms', { slug: 'privacy-policy' })
            }
          />
        </View>

        {/* Sign Out & Account Deletion */}
        {user && (
          <View style={styles.groupCard}>
            <MenuRow
              icon={<LogOut size={18} color={colors.danger} />}
              label="Sign Out"
              onPress={handleSignOut}
              danger
            />
            <View style={styles.sep} />
            <MenuRow
              icon={<Trash2 size={18} color={colors.danger} />}
              label="Delete Account"
              subtitle="Required by App Store & Play Store policies"
              onPress={confirmDeleteAccount}
              danger
            />
          </View>
        )}

        {/* App Version Footer */}
        <View style={styles.versionWrap}>
          <Text style={styles.versionText}>
            {APP_INFO.name} {APP_VERSION_LABEL}
            {ACTIVE_ENV !== 'production' ? ` • ${ENV_CONFIG.label}` : ''}
            {apiVersion ? ` • API ${apiVersion}` : ''}
          </Text>
          <View style={styles.versionStatusRow}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor:
                    apiStatus === 'connected' ? colors.success : colors.warning,
                },
              ]}
            />
            <Text style={styles.versionSub}>
              {apiStatus === 'connected'
                ? 'Server connected'
                : 'Server unreachable'}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setEditVisible(false)}>
                <X size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Full Name</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder="Your name"
              placeholderTextColor={colors.muted}
              style={styles.modalInput}
            />

            <Text style={styles.fieldLabel}>Phone Number</Text>
            <TextInput
              value={editPhone}
              onChangeText={setEditPhone}
              placeholder="+356 7900 0000"
              placeholderTextColor={colors.muted}
              keyboardType="phone-pad"
              style={styles.modalInput}
            />

            <View style={styles.modalSwitchRow}>
              <View style={styles.flex}>
                <Text style={styles.menuLabel}>Promotional Emails</Text>
                <Text style={styles.menuSub}>
                  Receive coupon codes & seasonal offers
                </Text>
              </View>
              <Switch
                value={editPromo}
                onValueChange={setEditPromo}
                trackColor={{ false: colors.border, true: colors.primaryBorder }}
                thumbColor={editPromo ? colors.primary : colors.muted}
              />
            </View>

            <TouchableOpacity
              onPress={handleSaveProfile}
              disabled={savingProfile}
              style={styles.modalSaveBtn}
            >
              {savingProfile ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.modalSaveText}>Save Changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.accent,
  },
  userName: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.heading,
  },
  userEmail: {
    fontSize: 12,
    color: colors.body,
    marginTop: 2,
  },
  userPhone: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  guestIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  guestTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.heading,
  },
  guestSub: {
    fontSize: 13,
    color: colors.body,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 19,
  },
  signInBtn: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  signInBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statNum: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.primary,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  pushCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  newsletterCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    gap: spacing.sm,
  },
  newsletterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  newsletterTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.heading,
  },
  newsletterSub: {
    fontSize: 12,
    color: colors.body,
  },
  newsletterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 4,
  },
  newsletterInput: {
    flex: 1,
    height: 42,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 13,
    color: colors.heading,
  },
  newsletterBtn: {
    height: 42,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newsletterBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
  newsletterFeedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  newsletterFeedbackText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
    flex: 1,
  },
  groupCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  menuIconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.heading,
  },
  menuSub: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  sep: {
    height: 1,
    backgroundColor: colors.surfaceAlt,
    marginLeft: 66,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadow.floating,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.heading,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.body,
    marginTop: spacing.xs,
  },
  modalInput: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 44,
    fontSize: 14,
    color: colors.heading,
  },
  modalSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  modalSaveBtn: {
    marginTop: spacing.md,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
  versionWrap: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: 4,
  },
  versionText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
  },
  versionStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  versionSub: {
    fontSize: 11,
    color: colors.muted,
  },
});
