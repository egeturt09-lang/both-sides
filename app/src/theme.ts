import type { Side } from '@/lib/types';

export const colors = {
  bg: '#0D0D0F',
  surface: '#16161A',
  surfaceRaised: '#1E1E23',
  border: '#2A2A31',
  text: '#EDEAE3',
  textMuted: '#8E8B95',
  textFaint: '#5D5B63',
  accent: '#EDEAE3',
  onAccent: '#0D0D0F',
  danger: '#E5736B',
  for: '#E6A85C',
  forSoft: 'rgba(230, 168, 92, 0.12)',
  against: '#7FA8E8',
  againstSoft: 'rgba(127, 168, 232, 0.12)',
};

export const sideColor: Record<Side, string> = { for: colors.for, against: colors.against };
export const sideSoft: Record<Side, string> = { for: colors.forSoft, against: colors.againstSoft };
export const sideLabel: Record<Side, string> = { for: 'For', against: 'Against' };

export const fonts = {
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodyBold: 'DMSans_700Bold',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 36 };
export const radius = { sm: 8, md: 12, lg: 18, pill: 999 };

// Content column width on wide (desktop web) screens.
export const MAX_WIDTH = 640;
