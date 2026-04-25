export const Colors = {
  // Primary gradient colors
  primaryDark: '#00327D',
  primary: '#0047AB',
  primaryLight: '#1A5DC8',

  // Background
  background: '#F3F5F7',
  backgroundDark: '#0A0F1E',
  surface: '#FFFFFF',
  surfaceSecondary: '#F8FAFC',

  // Text
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',

  // Status
  error: '#BA1A1A',
  errorLight: '#FFDAD6',
  success: '#4EDEA3',
  successDark: '#00593C',
  successLight: '#E8FFF6',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',

  // Borders
  border: '#E2E8F0',
  borderLight: '#F1F5F9',

  // Chart colors
  chartBlue: '#0047AB',
  chartGreen: '#4EDEA3',
  chartRed: '#BA1A1A',
  chartOrange: '#F59E0B',
  chartPurple: '#8B5CF6',

  // Category colors
  food: '#F59E0B',
  travel: '#06B6D4',
  beauty: '#EC4899',
  shopping: '#8B5CF6',
  home: '#F97316',
  utilities: '#10B981',
  entertainment: '#EF4444',
  transport: '#3B82F6',
  health: '#14B8A6',
  education: '#6366F1',
  salary: '#22C55E',
  investment: '#0EA5E9',
  other: '#94A3B8',

  // Overlay
  overlay: 'rgba(0,0,0,0.5)',
  overlayLight: 'rgba(0,0,0,0.2)',
};

export const Fonts = {
  regular: 'System',
  medium: 'System',
  semiBold: 'System',
  bold: 'System',
};

export const FontSizes = {
  xs: 10,
  sm: 12,
  md: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 32,
  '5xl': 40,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
};

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  '2xl': 24,
  full: 9999,
};

export const Shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const CATEGORY_ICONS: Record<string, { icon: string; color: string; bg: string }> = {
  food: { icon: 'restaurant', color: '#F59E0B', bg: '#FEF3C7' },
  travel: { icon: 'airplane', color: '#06B6D4', bg: '#CFFAFE' },
  beauty: { icon: 'flower', color: '#EC4899', bg: '#FCE7F3' },
  shopping: { icon: 'bag-handle', color: '#8B5CF6', bg: '#EDE9FE' },
  home: { icon: 'home', color: '#F97316', bg: '#FFEDD5' },
  utilities: { icon: 'flash', color: '#10B981', bg: '#D1FAE5' },
  entertainment: { icon: 'game-controller', color: '#EF4444', bg: '#FEE2E2' },
  transport: { icon: 'car', color: '#3B82F6', bg: '#DBEAFE' },
  health: { icon: 'medkit', color: '#14B8A6', bg: '#CCFBF1' },
  education: { icon: 'school', color: '#6366F1', bg: '#E0E7FF' },
  salary: { icon: 'cash', color: '#22C55E', bg: '#DCFCE7' },
  investment: { icon: 'trending-up', color: '#0EA5E9', bg: '#E0F2FE' },
  dining: { icon: 'restaurant', color: '#F59E0B', bg: '#FEF3C7' },
  groceries: { icon: 'cart', color: '#22C55E', bg: '#DCFCE7' },
  other: { icon: 'ellipsis-horizontal', color: '#94A3B8', bg: '#F1F5F9' },
};
