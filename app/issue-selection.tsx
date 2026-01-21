import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '../components/ActionButton';
import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { radius, spacing } from '../constants/layout';
import { colors, fonts } from '../constants/theme';
import { useProfileDraft } from '../lib/profile/draft-store';

const ISSUE_OPTIONS = [
  'Housing justice',
  'Public education',
  'Transit access',
  'Climate resilience',
  'Community safety',
  'Mutual aid',
  'Workers rights',
  'Immigrant support',
  'Food access',
  'Youth programs',
];

export default function IssueSelectionScreen() {
  const router = useRouter();
  const { profileDraft, suggestedIssues, updateProfileDraft } = useProfileDraft();
  const [selectedIssues, setSelectedIssues] = useState<string[]>(() => {
    if (profileDraft.issueTags.length > 0) {
      return profileDraft.issueTags;
    }
    if (suggestedIssues.length > 0) {
      return suggestedIssues;
    }
    return [];
  });

  const allIssues = useMemo(() => {
    return Array.from(new Set([...suggestedIssues, ...ISSUE_OPTIONS]));
  }, [suggestedIssues]);

  const toggleIssue = useCallback((issue: string) => {
    setSelectedIssues((current) =>
      current.includes(issue)
        ? current.filter((item) => item !== issue)
        : [...current, issue]
    );
  }, []);

  const canContinue = selectedIssues.length > 0;

  const handleContinue = useCallback(() => {
    updateProfileDraft({ issueTags: selectedIssues });
    router.push('/matches');
  }, [router, selectedIssues, updateProfileDraft]);

  const handleSkip = useCallback(() => {
    if (selectedIssues.length > 0) {
      updateProfileDraft({ issueTags: selectedIssues });
    }
    router.push('/matches');
  }, [router, selectedIssues, updateProfileDraft]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.kicker}>Issue selection</Text>
        <Text style={styles.title}>Pick what you want to focus on</Text>
        <Text style={styles.subtitle}>
          Choose at least one issue so we can match you with local organizations.
        </Text>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Issues</Text>
          <Text style={styles.cardBody}>Selected: {selectedIssues.length}</Text>
          {suggestedIssues.length > 0 ? (
            <Text style={styles.cardBody}>Recommended based on your onboarding.</Text>
          ) : null}
          <View style={styles.chipWrap}>
            {allIssues.map((issue) => {
              const isSelected = selectedIssues.includes(issue);
              return (
                <Pressable
                  key={issue}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => toggleIssue(issue)}
                  style={({ pressed }) => [
                    styles.chip,
                    isSelected && styles.chipSelected,
                    pressed && styles.chipPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      isSelected && styles.chipTextSelected,
                    ]}
                  >
                    {issue}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <View style={styles.buttonColumn}>
          <ActionButton
            label="Continue to matches"
            onPress={handleContinue}
            disabled={!canContinue}
          />
          <ActionButton
            label="Skip for now"
            variant="secondary"
            onPress={handleSkip}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceStrong,
  },
  chipSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  chipPressed: {
    transform: [{ scale: 0.98 }],
  },
  chipText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.ink,
  },
  chipTextSelected: {
    color: colors.inkOnAccent,
  },
  buttonColumn: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
});
