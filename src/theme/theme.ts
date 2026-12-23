export const colors = {
  primary: '#136E43',
  primaryDark: '#0D5231',
  primarySoft: '#E7F4ED',
  primaryBorder: '#B7E1CA',
  accent: '#FEF303',
  accentSoft: '#FFFCE0',
  secondary: '#1A1A1A',
  heading: '#111827',
  body: '#4B5563',
  muted: '#9CA3AF',
  background: '#F6F8F7',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F4F6',
  border: '#E5E7EB',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  success: '#059669',
  successSoft: '#ECFDF5',
  info: '#2563EB',
  infoSoft: '#EFF6FF',
  star: '#F59E0B',
  white: '#FFFFFF',
  black: '#000000',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 999,
};

export const shadow = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  floating: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
};

export const formatEuro = (amount: number): string =>
  `€${Number(amount || 0).toFixed(2)}`;
