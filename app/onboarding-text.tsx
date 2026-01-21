import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ActionButton } from '../components/ActionButton';
import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { useTextOnboarding } from '../hooks/use-text-onboarding';
import { radius, spacing } from '../constants/layout';
import { colors, fonts } from '../constants/theme';
import { getProfileHighlights } from '../lib/profile/format';

export default function OnboardingTextScreen() {
  const router = useRouter();
  const { status, error, profileDraft, suggestedIssues, submit, reset } =
    useTextOnboarding();
  const [input, setInput] = useState('');

  const isProcessing = status === 'processing';
  const isSuccess = status === 'success';
  const canSubmit = input.trim().length > 0 && !isProcessing;
  const profileHighlights = useMemo(
    () => getProfileHighlights(profileDraft).filter((item) => item.value.length > 0),
    [profileDraft]
  );

  return (
    <Screen showBackground={false}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.kicker}>Text onboarding</Text>
          <Text style={styles.title}>Share what matters to you</Text>
          <Text style={styles.subtitle}>
            Answer in your own words. We will summarize your response into editable
            profile fields.
          </Text>

          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Your response</Text>
            <Text style={styles.cardBody}>
              Mention the issues you care about, how you want to help, and any
              constraints.
            </Text>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="I care about housing and food access. I can volunteer on weekends..."
              placeholderTextColor={colors.muted}
              style={styles.input}
              multiline
              editable={!isProcessing}
              textAlignVertical="top"
            />
            {error ? <Text style={styles.errorBody}>{error}</Text> : null}
            {isProcessing ? (
              <View style={styles.processingRow}>
                <ActivityIndicator color={colors.accentCool} />
                <Text style={styles.processingText}>Building your profile…</Text>
              </View>
            ) : null}
            <View style={styles.buttonColumn}>
              <ActionButton
                label="Build my profile"
                onPress={() => submit(input)}
                disabled={!canSubmit}
              />
              <ActionButton
                label="Use voice instead"
                variant="secondary"
                onPress={() => router.push('/onboarding-voice')}
              />
            </View>
          </Card>

          {isSuccess ? (
            <Card style={styles.card}>
              <Text style={styles.cardTitle}>Your draft so far</Text>
              {profileHighlights.length === 0 ? (
                <Text style={styles.cardBody}>
                  We could not pull any profile details yet. Try adding more detail
                  above.
                </Text>
              ) : (
                <View style={styles.highlightList}>
                  {profileHighlights.map((item) => (
                    <View key={item.label} style={styles.highlightRow}>
                      <Text style={styles.highlightLabel}>{item.label}</Text>
                      <Text style={styles.highlightValue}>{item.value}</Text>
                    </View>
                  ))}
                </View>
              )}
              {suggestedIssues.length > 0 ? (
                <Text style={styles.cardBody}>
                  Suggested issues: {suggestedIssues.join(', ')}
                </Text>
              ) : null}
              <View style={styles.buttonColumn}>
                <ActionButton
                  label="Continue to issue selection"
                  onPress={() => router.push('/issue-selection')}
                />
                <ActionButton
                  label="Edit response"
                  variant="secondary"
                  onPress={reset}
                />
              </View>
            </Card>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingBottom: spacing.xl,
  },
  kicker: {
    fontFamily: fonts.body,
    color: colors.muted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontSize: 12,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 28,
    color: colors.ink,
    marginTop: spacing.sm,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.muted,
    marginTop: spacing.sm,
    lineHeight: 22,
  },
  card: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  cardTitle: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: colors.ink,
  },
  cardBody: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
  input: {
    minHeight: 140,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceStrong,
    padding: spacing.md,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.ink,
    lineHeight: 20,
  },
  errorBody: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.error,
    lineHeight: 18,
  },
  processingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  processingText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
  },
  buttonColumn: {
    gap: spacing.sm,
  },
  highlightList: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  highlightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  highlightLabel: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  highlightValue: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.ink,
  },
});
