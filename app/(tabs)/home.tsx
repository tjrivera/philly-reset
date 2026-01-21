import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton } from '../../components/ActionButton';
import { Card } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { spacing } from '../../constants/layout';
import { colors, fonts } from '../../constants/theme';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.kicker}>Philadelphia-first civic onboarding</Text>
        <Text style={styles.title}>Reset</Text>
        <Text style={styles.subtitle}>
          Start with a short voice conversation to build your civic profile and
          connect with local opportunities.
        </Text>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Start onboarding</Text>
          <Text style={styles.cardBody}>
            Takes about 3 minutes. You can stop anytime. We will summarize what
            you share so you can edit before saving.
          </Text>
          <Text style={styles.cardMeta}>
            Your transcript is used to build your civic profile. You can delete it.
          </Text>
          <ActionButton
            label="Start voice onboarding"
            onPress={() => router.push('/onboarding-voice')}
            style={styles.cardButton}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>What you will get</Text>
          <Text style={styles.cardBody}>
            A ranked list of Philadelphia orgs, clear next steps, and a curated
            feed of events and actions.
          </Text>
        </Card>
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
    fontSize: 40,
    color: colors.ink,
    marginTop: spacing.sm,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 16,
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
    fontSize: 20,
    color: colors.ink,
  },
  cardBody: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
  cardMeta: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
    lineHeight: 18,
  },
  cardButton: {
    alignSelf: 'stretch',
  },
});
