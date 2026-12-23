import React from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Bell,
  ChevronRight,
  FileText,
  HelpCircle,
  Info,
  LogIn,
  LogOut,
  MapPin,
  Package,
  Shield,
  Ticket,
  Trash2,
  User as UserIcon,
} from 'lucide-react-native';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ProfileScreen() {
  const navigation = useNavigation<Nav>();
  const user = useAppStore((s) => s.user);
  const orders = useAppStore((s) => s.orders);
  const addresses = useAppStore((s) => s.addresses);
  const pushAlertsEnabled = useAppStore((s) => s.pushAlertsEnabled);
  const togglePushAlerts = useAppStore((s) => s.togglePushAlerts);
  const signOut = useAppStore((s) => s.signOut);
  const deleteAccount = useAppStore((s) => s.deleteAccount);

  const inProgressCount = orders.filter((o) =>
    ['pending', 'processing', 'ready_for_pickup', 'picked_up'].includes(o.status)
  ).length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Delete Account?',
      'This will deactivate your account and sign you out on all devices. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteAccount(),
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
      >
        {/* User Profile / Guest Sign-In Card */}
        {user ? (
          <View style={styles.profileCard}>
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
            <View style={styles.flex}>
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
              <Text style={styles.userPhone}>{user.phone}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.guestCard}>
            <View style={styles.guestIcon}>
              <UserIcon size={26} color={colors.primary} />
            </View>
            <Text style={styles.guestTitle}>Sign in to iumami</Text>
            <Text style={styles.guestSub}>
              Save Malta addresses, track orders live, and unlock promo coupons.
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Auth')}
              style={styles.signInBtn}
            >
              <LogIn size={16} color={colors.white} />
              <Text style={styles.signInBtnText}>Continue with Google / Apple</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Stats */}
        {user && (
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{orders.length}</Text>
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
              onValueChange={togglePushAlerts}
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
              subtitle={`${orders.length} orders placed`}
              onPress={() => navigation.navigate('Orders')}
            />
            <View style={styles.sep} />
            <MenuRow
              icon={<MapPin size={18} color={colors.primary} />}
              label="Saved Addresses"
              subtitle={`${addresses.length} / 3 Malta locations`}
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

        {/* Public Info & Legal */}
        <View style={styles.groupCard}>
          <MenuRow
            icon={<Info size={18} color={colors.body} />}
            label="About iumami"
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
              onPress={signOut}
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
      </ScrollView>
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
});
