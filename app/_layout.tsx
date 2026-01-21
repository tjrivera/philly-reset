import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../constants/theme';
import { ProfileDraftProvider } from '../lib/profile/draft-store';

export default function RootLayout() {
  return (
    <ProfileDraftProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </ProfileDraftProvider>
  );
}
