import { Platform } from 'react-native';

export const colors = {
  background: '#F7F0E8',
  surface: '#FFF7EE',
  surfaceStrong: '#F2E6D7',
  surfaceMuted: '#F9EFE4',
  ink: '#1B1B1B',
  muted: '#6F6559',
  accent: '#C65E3C',
  accentSoft: '#E9A37A',
  accentCool: '#1E6C63',
  border: '#E3D4C2',
  success: '#2E7D63',
  warning: '#B45309',
  error: '#9B1C1C',
  successSurface: '#E6F4EE',
  warningSurface: '#FDEFD2',
  errorSurface: '#FBEAEA',
  bubbleUser: '#EEE1D2',
  inkOnAccent: '#1B120E',
};

export const fonts = {
  display: Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' }),
  body: Platform.select({
    ios: 'Avenir Next',
    android: 'sans-serif-medium',
    default: 'System',
  }),
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
};
