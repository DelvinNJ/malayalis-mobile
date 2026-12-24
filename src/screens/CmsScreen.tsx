import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import {
  Calendar,
  CheckCircle2,
  Mail,
  Phone,
  Send,
  Sparkles,
  WifiOff,
} from 'lucide-react-native';
import {
  fetchAboutUs,
  fetchCmsPage,
  fetchContactUs,
  submitContactEnquiry,
} from '../api/contentApi';
import { APP_INFO, APP_VERSION_LABEL } from '../config/appInfo';
import { useAppStore } from '../stores/useAppStore';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { EmptyState } from '../components/EmptyState';
import { RootStackParamList } from '../navigation/types';
import { AboutPageData, CmsPageData, SupportContact } from '../types/models';

type Route = RouteProp<RootStackParamList, 'Cms'>;

const TITLES: Record<Route['params']['slug'], string> = {
  'about-us': 'About iUMAMi',
  'contact-us': 'Contact & Support',
  'terms-and-conditions': 'Terms & Conditions',
  'privacy-policy': 'Privacy Policy',
};

export function CmsScreen() {
  const route = useRoute<Route>();
  const navigation = useNavigation();
  const slug = route.params.slug;

  const user = useAppStore((s) => s.user);
  const bootstrapContact = useAppStore((s) => s.supportContact);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [aboutData, setAboutData] = useState<AboutPageData | null>(null);
  const [contactData, setContactData] = useState<SupportContact | null>(
    bootstrapContact
  );
  const [cmsData, setCmsData] = useState<CmsPageData | null>(null);

  // Contact form state
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const loadContent = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      if (slug === 'about-us') {
        const res = await fetchAboutUs();
        setAboutData(res);
      } else if (slug === 'contact-us') {
        const res = await fetchContactUs();
        setContactData(res);
      } else {
        const res = await fetchCmsPage(slug);
        setCmsData(res);
      }
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          'Unable to load content from the iUMAMi server.'
      );
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      Alert.alert(
        'Missing Fields',
        'Please enter your name, email, subject, and message.'
      );
      return;
    }

    setSubmitting(true);
    setSentMessage(null);
    try {
      const res = await submitContactEnquiry({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSentMessage(
        res.message || 'Your message has been sent successfully.'
      );
      setSubject('');
      setMessage('');
    } catch (err: any) {
      const errors = err?.response?.data?.errors;
      const firstValidation =
        errors && typeof errors === 'object'
          ? Object.values(errors).flat()[0]
          : null;
      const apiMsg =
        (typeof firstValidation === 'string' ? firstValidation : null) ||
        err?.response?.data?.message ||
        'Could not reach the iUMAMi server. Please check your connection and try again.';
      Alert.alert('Could Not Send Enquiry', apiMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const openTel = (phone: string) => {
    Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`).catch(() => {});
  };

  const openMail = (addr: string) => {
    Linking.openURL(`mailto:${addr}`).catch(() => {});
  };

  const resolvedContact: SupportContact = {
    primary_phone:
      contactData?.primary_phone ?? bootstrapContact?.primary_phone ?? null,
    secondary_phone:
      contactData?.secondary_phone ?? bootstrapContact?.secondary_phone ?? null,
    primary_email:
      contactData?.primary_email ?? bootstrapContact?.primary_email ?? null,
    secondary_email:
      contactData?.secondary_email ?? bootstrapContact?.secondary_email ?? null,
  };

  const hasContactDetails = Boolean(
    resolvedContact.primary_phone ||
      resolvedContact.secondary_phone ||
      resolvedContact.primary_email ||
      resolvedContact.secondary_email
  );

  return (
    <ScreenLayout
      title={cmsData?.title || TITLES[slug]}
      onBack={() => navigation.goBack()}
    >
      {loading && !aboutData && !cmsData && slug !== 'contact-us' ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loaderText}>Loading content...</Text>
        </View>
      ) : errorMsg && !aboutData && !cmsData && slug !== 'contact-us' ? (
        <EmptyState
          icon={<WifiOff size={28} color={colors.warning} />}
          title="Could not load page"
          subtitle={errorMsg}
          actionLabel="Retry"
          onAction={loadContent}
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadContent}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          {slug === 'contact-us' ? (
            <View style={styles.gap}>
              {hasContactDetails && (
                <View style={styles.card}>
                  <Text style={styles.heading}>Get in Touch</Text>
                  {Boolean(resolvedContact.primary_phone) && (
                    <TouchableOpacity
                      onPress={() => openTel(resolvedContact.primary_phone!)}
                      style={styles.contactRow}
                    >
                      <Phone size={16} color={colors.primary} />
                      <Text style={styles.contactLink}>
                        {resolvedContact.primary_phone}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {Boolean(resolvedContact.secondary_phone) && (
                    <TouchableOpacity
                      onPress={() => openTel(resolvedContact.secondary_phone!)}
                      style={styles.contactRow}
                    >
                      <Phone size={16} color={colors.primary} />
                      <Text style={styles.contactLink}>
                        {resolvedContact.secondary_phone}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {Boolean(resolvedContact.primary_email) && (
                    <TouchableOpacity
                      onPress={() => openMail(resolvedContact.primary_email!)}
                      style={styles.contactRow}
                    >
                      <Mail size={16} color={colors.primary} />
                      <Text style={styles.contactLink}>
                        {resolvedContact.primary_email}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {Boolean(resolvedContact.secondary_email) && (
                    <TouchableOpacity
                      onPress={() => openMail(resolvedContact.secondary_email!)}
                      style={styles.contactRow}
                    >
                      <Mail size={16} color={colors.primary} />
                      <Text style={styles.contactLink}>
                        {resolvedContact.secondary_email}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              <View style={styles.card}>
                <Text style={styles.heading}>Send an Enquiry</Text>

                {sentMessage && (
                  <View style={styles.successBanner}>
                    <CheckCircle2 size={16} color={colors.success} />
                    <Text style={styles.successText}>{sentMessage}</Text>
                  </View>
                )}

                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Your Name"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email Address"
                  placeholderTextColor={colors.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                />
                <TextInput
                  value={subject}
                  onChangeText={setSubject}
                  placeholder="Subject (e.g. Order support, Delivery area)"
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                />
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  placeholder="How can we help?"
                  placeholderTextColor={colors.muted}
                  multiline
                  style={[styles.input, styles.textArea]}
                />
                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={submitting}
                  activeOpacity={0.85}
                  style={[styles.btn, submitting && styles.btnDisabled]}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Send size={15} color={colors.white} />
                  )}
                  <Text style={styles.btnText}>
                    {submitting ? 'Sending...' : 'Send Message'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : slug === 'about-us' && aboutData ? (
            <View style={styles.gap}>
              {Boolean(aboutData.intro_image_url) && (
                <Image
                  source={{ uri: aboutData.intro_image_url! }}
                  style={styles.heroImage}
                />
              )}

              <View style={styles.card}>
                {Boolean(aboutData.intro_subtitle) && (
                  <Text style={styles.eyebrow}>{aboutData.intro_subtitle}</Text>
                )}
                <Text style={styles.heading}>
                  {aboutData.intro_title || TITLES[slug]}
                </Text>
                {Boolean(aboutData.intro_description) && (
                  <Text style={styles.body}>{aboutData.intro_description}</Text>
                )}
                {Boolean(aboutData.reservation_phone) && (
                  <TouchableOpacity
                    onPress={() => openTel(aboutData.reservation_phone)}
                    style={styles.contactRow}
                  >
                    <Phone size={15} color={colors.primary} />
                    <Text style={styles.contactLink}>
                      Call us: {aboutData.reservation_phone}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {(Boolean(aboutData.mission_title) ||
                aboutData.mission_features.length > 0) && (
                <View style={styles.card}>
                  {Boolean(aboutData.mission_subtitle) && (
                    <Text style={styles.eyebrow}>
                      {aboutData.mission_subtitle}
                    </Text>
                  )}
                  <Text style={styles.heading}>
                    {aboutData.mission_title || 'Our Mission'}
                  </Text>
                  {Boolean(aboutData.mission_description) && (
                    <Text style={styles.body}>
                      {aboutData.mission_description}
                    </Text>
                  )}
                  {aboutData.mission_features.map((feat, idx) => (
                    <View key={idx} style={styles.featureRow}>
                      <View style={styles.featureIcon}>
                        <Sparkles size={15} color={colors.primary} />
                      </View>
                      <View style={styles.flex}>
                        <Text style={styles.featureTitle}>{feat.title}</Text>
                        <Text style={styles.featureDesc}>
                          {feat.description}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {aboutData.journeys.length > 0 && (
                <View style={styles.card}>
                  {Boolean(aboutData.journey_subtitle) && (
                    <Text style={styles.eyebrow}>
                      {aboutData.journey_subtitle}
                    </Text>
                  )}
                  <Text style={styles.heading}>
                    {aboutData.journey_title || 'Our Journey'}
                  </Text>
                  {Boolean(aboutData.journey_description) && (
                    <Text style={styles.body}>
                      {aboutData.journey_description}
                    </Text>
                  )}
                  {aboutData.journeys.map((step, idx) => (
                    <View key={idx} style={styles.journeyRow}>
                      <View style={styles.yearBadge}>
                        <Text style={styles.yearText}>{step.year}</Text>
                      </View>
                      <View style={styles.flex}>
                        <Text style={styles.featureTitle}>{step.title}</Text>
                        <Text style={styles.featureDesc}>
                          {step.description}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              <Text style={styles.versionFooter}>
                {APP_INFO.name} Mobile {APP_VERSION_LABEL}
              </Text>
            </View>
          ) : cmsData ? (
            <View style={styles.card}>
              <View style={styles.cmsHeader}>
                <Text style={styles.heading}>{cmsData.title}</Text>
                {Boolean(cmsData.last_updated) && (
                  <View style={styles.updatedPill}>
                    <Calendar size={12} color={colors.primary} />
                    <Text style={styles.updatedText}>
                      Updated {cmsData.last_updated}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.body}>{cmsData.plain_content}</Text>
            </View>
          ) : null}
        </ScrollView>
      )}
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loaderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loaderText: {
    fontSize: 13,
    color: colors.muted,
    fontWeight: '600',
  },
  scroll: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  gap: {
    gap: spacing.md,
  },
  heroImage: {
    width: '100%',
    height: 190,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
    ...shadow.card,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
  },
  heading: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.heading,
  },
  body: {
    fontSize: 14,
    color: colors.body,
    lineHeight: 22,
  },
  cmsHeader: {
    gap: spacing.xs,
  },
  updatedPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  updatedText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  contactLink: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  successText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 46,
    fontSize: 13,
    color: colors.heading,
  },
  textArea: {
    height: 104,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    height: 46,
    borderRadius: radius.md,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  featureIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.heading,
  },
  featureDesc: {
    fontSize: 13,
    color: colors.body,
    lineHeight: 19,
    marginTop: 2,
  },
  journeyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingTop: spacing.xs,
  },
  yearBadge: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
    minWidth: 56,
    alignItems: 'center',
  },
  yearText: {
    fontSize: 12,
    fontWeight: '900',
    color: colors.accent,
  },
  versionFooter: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
    marginTop: spacing.sm,
  },
});
