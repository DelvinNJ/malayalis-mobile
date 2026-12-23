import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { Mail, Phone, Send } from 'lucide-react-native';
import { colors, radius, shadow, spacing } from '../theme/theme';
import { ScreenLayout } from '../components/ScreenLayout';
import { RootStackParamList } from '../navigation/types';

type Route = RouteProp<RootStackParamList, 'Cms'>;

const TITLES: Record<Route['params']['slug'], string> = {
  'about-us': 'About iumami',
  'contact-us': 'Contact & Support',
  'terms-and-conditions': 'Terms & Conditions',
  'privacy-policy': 'Privacy Policy',
};

export function CmsScreen() {
  const route = useRoute<Route>();
  const navigation = useNavigation();
  const slug = route.params.slug;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = () => {
    if (!name.trim() || !email.trim() || !message.trim()) {
      Alert.alert('Missing Fields', 'Please complete all fields to send your enquiry.');
      return;
    }
    Alert.alert('Enquiry Sent', 'Our Malta support team will respond shortly.');
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <ScreenLayout title={TITLES[slug]} onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {slug === 'contact-us' ? (
          <View style={styles.gap}>
            <View style={styles.card}>
              <Text style={styles.heading}>Get in Touch</Text>
              <View style={styles.contactRow}>
                <Phone size={16} color={colors.primary} />
                <Text style={styles.body}>+356 2134 5678</Text>
              </View>
              <View style={styles.contactRow}>
                <Mail size={16} color={colors.primary} />
                <Text style={styles.body}>support@iumami.mt</Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.heading}>Send an Enquiry</Text>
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
                value={message}
                onChangeText={setMessage}
                placeholder="How can we help?"
                placeholderTextColor={colors.muted}
                multiline
                style={[styles.input, styles.textArea]}
              />
              <TouchableOpacity onPress={handleSubmit} style={styles.btn}>
                <Send size={15} color={colors.white} />
                <Text style={styles.btnText}>Send Message</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.heading}>{TITLES[slug]}</Text>
            <Text style={styles.body}>
              {slug === 'about-us'
                ? 'iumami connects customers across Malta with authentic Kerala kitchens, fresh South Indian groceries, bakeries, and daily essentials — delivered directly to your door or ready for quick counter pickup.'
                : slug === 'terms-and-conditions'
                  ? 'All orders placed through iumami are fulfilled by our partner stores across Malta. Delivery availability is subject to store operating hours and delivery radius. Cash on Delivery (COD) is collected upon handoff.'
                  : 'We collect only the contact details and pinned delivery addresses needed to fulfill and track your orders. You may update your preferences or permanently delete your account at any time from your Profile settings.'}
            </Text>
            <Text style={styles.note}>
              Content will sync dynamically from your Laravel CMS API (`/api/v1/cms/{slug}`).
            </Text>
          </View>
        )}
      </ScrollView>
    </ScreenLayout>
  );
}

const styles = StyleSheet.create({
  scroll: {
    padding: spacing.lg,
  },
  gap: {
    gap: spacing.md,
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
  heading: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.heading,
  },
  body: {
    fontSize: 14,
    color: colors.body,
    lineHeight: 22,
  },
  note: {
    fontSize: 12,
    color: colors.muted,
    fontStyle: 'italic',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
    height: 96,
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
  btnText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
});
