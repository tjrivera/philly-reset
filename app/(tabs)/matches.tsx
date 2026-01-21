import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card } from '../../components/Card';
import { ActionButton } from '../../components/ActionButton';
import { Screen } from '../../components/Screen';
import { spacing } from '../../constants/layout';
import { colors, fonts } from '../../constants/theme';
import { useProfileDraft } from '../../lib/profile/draft-store';
import { useMatches } from '../../hooks/use-matches';

export default function MatchesScreen() {
  const { profileDraft } = useProfileDraft();
  const issueTags = profileDraft.issueTags;
  const { matches, actionOptions, followedOrgIds, actionsByOrg, canFollow, matchesStatus, isLoading, error, toggleFollow, toggleAction } =
    useMatches(issueTags);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Org matches</Text>
          <Text style={styles.subtitle}>
            Ranked Philadelphia orgs with clear reasons and next steps.
          </Text>
        </View>

        {issueTags.length > 0 ? (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Based on your issues</Text>
            <Text style={styles.cardBody}>{issueTags.join(', ')}</Text>
          </Card>
        ) : null}

        {error ? (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>
              {matchesStatus === 'error' ? 'Matches are offline' : 'We could not sync your follow'}
            </Text>
            <Text style={styles.cardBody}>{error}</Text>
          </Card>
        ) : null}

        {isLoading ? (
          <View style={styles.list}>
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={`skeleton-${index}`} style={styles.card}>
                <View style={styles.skeletonHeader}>
                  <View>
                    <View style={[styles.skeletonLine, styles.skeletonTitle]} />
                    <View style={[styles.skeletonLine, styles.skeletonBody]} />
                  </View>
                  <View style={[styles.skeletonButton, styles.skeletonLine]} />
                </View>
                <View style={styles.skeletonTags}>
                  {Array.from({ length: 3 }).map((__, tagIndex) => (
                    <View key={`tag-${tagIndex}`} style={styles.skeletonPill} />
                  ))}
                </View>
                <View style={styles.skeletonLine} />
                <View style={[styles.skeletonLine, styles.skeletonShort]} />
              </Card>
            ))}
          </View>
        ) : (
          <View style={styles.list}>
            {matches.map((match) => {
              const isFollowed = followedOrgIds.includes(match.id);
              const selectedActions = actionsByOrg[match.id] ?? [];

              return (
                <Card key={match.id} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View style={styles.cardHeaderCopy}>
                      <Text style={styles.cardTitle}>{match.name}</Text>
                      <Text style={styles.cardBody}>{match.mission}</Text>
                    </View>
                    <ActionButton
                      label={isFollowed ? 'Following' : 'Follow'}
                      variant={isFollowed ? 'secondary' : 'primary'}
                      onPress={() => toggleFollow(match.id)}
                      disabled={!canFollow}
                      style={styles.followButton}
                    />
                  </View>

                  <View style={styles.tagWrap}>
                    {match.issues.map((issue) => (
                      <View key={issue} style={styles.tag}>
                        <Text style={styles.tagText}>{issue}</Text>
                      </View>
                    ))}
                  </View>

                  <Text style={styles.sectionTitle}>Why this match</Text>
                  <View style={styles.reasonList}>
                    {match.reasons.map((reason) => (
                      <Text key={reason} style={styles.reasonText}>
                        • {reason}
                      </Text>
                    ))}
                  </View>

                  {isFollowed ? (
                    <View style={styles.actionsSection}>
                      <Text style={styles.sectionTitle}>Ways you want to help</Text>
                      <View style={styles.tagWrap}>
                        {actionOptions.map((action) => {
                          const isSelected = selectedActions.includes(action);
                          return (
                            <Pressable
                              key={action}
                              accessibilityRole="button"
                              accessibilityState={{ selected: isSelected }}
                              onPress={() => {
                                if (canFollow) {
                                  toggleAction(match.id, action);
                                }
                              }}
                              style={({ pressed }) => [
                                styles.actionChip,
                                isSelected && styles.actionChipSelected,
                                pressed && styles.actionChipPressed,
                                !canFollow && styles.actionChipDisabled,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.actionChipText,
                                  isSelected && styles.actionChipTextSelected,
                                ]}
                              >
                                {action}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  ) : null}
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xl,
  },
  header: {
    gap: spacing.sm,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 28,
    color: colors.ink,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
  list: {
    marginTop: spacing.lg,
    gap: spacing.lg,
  },
  card: {
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  cardHeaderCopy: {
    flex: 1,
    gap: spacing.xs,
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
  followButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  skeletonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  skeletonLine: {
    height: 12,
    borderRadius: 8,
    backgroundColor: colors.surfaceStrong,
  },
  skeletonTitle: {
    width: 160,
  },
  skeletonBody: {
    width: 220,
    marginTop: spacing.xs,
  },
  skeletonShort: {
    width: 120,
  },
  skeletonButton: {
    width: 80,
    height: 32,
  },
  skeletonTags: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  skeletonPill: {
    width: 70,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surfaceStrong,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tag: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.lg,
    backgroundColor: colors.surfaceStrong,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.ink,
  },
  sectionTitle: {
    fontFamily: fonts.display,
    fontSize: 16,
    color: colors.ink,
  },
  reasonList: {
    gap: spacing.xs,
  },
  reasonText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    lineHeight: 18,
  },
  actionsSection: {
    gap: spacing.sm,
  },
  actionChip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.lg,
    backgroundColor: colors.surfaceStrong,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionChipSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  actionChipDisabled: {
    opacity: 0.6,
  },
  actionChipPressed: {
    transform: [{ scale: 0.98 }],
  },
  actionChipText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.ink,
  },
  actionChipTextSelected: {
    color: colors.inkOnAccent,
  },
});
