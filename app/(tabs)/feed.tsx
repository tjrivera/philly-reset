import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ActionButton } from '../../components/ActionButton';
import { Card } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { spacing } from '../../constants/layout';
import { colors, fonts } from '../../constants/theme';
import type { FeedItem, FeedItemType } from '../../feeds/types';
import { useFeed } from '../../hooks/use-feed';
import { useFollows } from '../../hooks/use-follows';
import { useProfileDraft } from '../../lib/profile/draft-store';

export default function FeedScreen() {
  const router = useRouter();
  const { profileDraft } = useProfileDraft();
  const { followedOrgIds, isLoading: followsLoading } = useFollows();

  const [selectedType, setSelectedType] = useState<'all' | FeedItemType>('all');
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);
  const [followedOnly, setFollowedOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(24)).current;

  const issueOptions = profileDraft.issueTags;
  const sortedIssues = useMemo(
    () => [...selectedIssues].sort((a, b) => a.localeCompare(b)),
    [selectedIssues]
  );
  const orgFilter = useMemo(
    () => (followedOnly ? [...followedOrgIds].sort() : []),
    [followedOnly, followedOrgIds]
  );
  const typeFilter = selectedType === 'all' ? [] : [selectedType];

  const { items, isLoading, error } = useFeed({
    issueTags: sortedIssues,
    orgIds: orgFilter,
    types: typeFilter,
  });

  const contentTabs: { label: string; value: 'all' | FeedItemType }[] = [
    { label: 'All', value: 'all' },
    { label: 'Events', value: 'event' },
    { label: 'Actions', value: 'action' },
    { label: 'Updates', value: 'update' },
  ];

  const toggleIssue = (issue: string) => {
    setSelectedIssues((current) =>
      current.includes(issue) ? current.filter((item) => item !== issue) : [...current, issue]
    );
  };

  const activeFilterCount =
    (selectedType === 'all' ? 0 : 1) +
    selectedIssues.length +
    (followedOnly ? 1 : 0);

  const clearFilters = () => {
    setSelectedType('all');
    setSelectedIssues([]);
    setFollowedOnly(false);
  };

  const openFilters = () => {
    backdropOpacity.setValue(0);
    sheetTranslateY.setValue(24);
    setFiltersOpen(true);
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(sheetTranslateY, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeFilters = () => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(sheetTranslateY, {
        toValue: 24,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setFiltersOpen(false);
      }
    });
  };

  return (
    <Screen>
      <Modal
        visible={filtersOpen}
        transparent
        animationType="none"
        onRequestClose={closeFilters}
      >
        <Animated.View style={[styles.modalBackdrop, { opacity: backdropOpacity }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close filters"
            onPress={closeFilters}
            style={styles.modalDismiss}
          />
          <Animated.View
            style={[
              styles.modalSheet,
              {
                transform: [{ translateY: sheetTranslateY }],
              },
            ]}
          >
            <Card style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.cardTitle}>Filters</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={closeFilters}
                >
                  <Text style={styles.modalClose}>Close</Text>
                </Pressable>
              </View>

              <Text style={styles.sectionLabel}>Content type</Text>
              <View style={styles.chipWrap}>
                {contentTabs.map((tab) => {
                  const isSelected = selectedType === tab.value;
                  return (
                    <Pressable
                      key={tab.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => setSelectedType(tab.value)}
                      style={({ pressed }) => [
                        styles.chip,
                        isSelected && styles.chipSelected,
                        pressed && styles.chipPressed,
                      ]}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.sectionLabel}>Issues</Text>
              {issueOptions.length === 0 ? (
                <Text style={styles.helperText}>
                  Add issue tags to personalize your feed.
                </Text>
              ) : (
                <View style={styles.chipWrap}>
                  {issueOptions.map((issue) => {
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
                        <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                          {issue}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              <View style={styles.filterRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: followedOnly }}
                  onPress={() => setFollowedOnly((current) => !current)}
                  style={({ pressed }) => [
                    styles.toggleChip,
                    followedOnly && styles.chipSelected,
                    pressed && styles.chipPressed,
                    (followsLoading || followedOrgIds.length === 0) && styles.chipDisabled,
                  ]}
                  disabled={followsLoading || followedOrgIds.length === 0}
                >
                  <Text style={[styles.chipText, followedOnly && styles.chipTextSelected]}>
                    Followed only
                  </Text>
                </Pressable>
                <Text style={styles.helperText}>
                  {followedOrgIds.length} followed
                </Text>
              </View>

              <View style={styles.modalActions}>
                <ActionButton label="Done" onPress={closeFilters} />
                <ActionButton
                  label="Clear filters"
                  variant="secondary"
                  onPress={clearFilters}
                />
              </View>
            </Card>
          </Animated.View>
        </Animated.View>
      </Modal>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View style={styles.headerCopy}>
              <Text style={styles.title}>Feed</Text>
              <Text style={styles.subtitle}>
                Actions and events from the orgs you follow and match with.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={openFilters}
              style={({ pressed }) => [
                styles.filterButton,
                pressed && styles.chipPressed,
              ]}
            >
              <Text style={styles.filterButtonText}>
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </Text>
            </Pressable>
          </View>
        </View>

        {error ? (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Feed is offline</Text>
            <Text style={styles.cardBody}>{error}</Text>
          </Card>
        ) : null}

        {isLoading ? (
          <View style={styles.list}>
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={`feed-skeleton-${index}`} style={styles.card}>
                <View style={styles.skeletonLine} />
                <View style={[styles.skeletonLine, styles.skeletonTitle]} />
                <View style={[styles.skeletonLine, styles.skeletonBody]} />
                <View style={styles.skeletonMetaRow}>
                  <View style={styles.skeletonPill} />
                  <View style={styles.skeletonPill} />
                </View>
              </Card>
            ))}
          </View>
        ) : items.length === 0 ? (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>No items yet</Text>
            <Text style={styles.cardBody}>
              Follow a few orgs or adjust your filters to see more.
            </Text>
            <ActionButton label="Go to matches" onPress={() => router.push('/matches')} />
          </Card>
        ) : (
          <View style={styles.list}>
            {items.map((item) => (
              <Card key={item.id} style={styles.card}>
                <View style={styles.itemHeader}>
                  <View style={styles.typePill}>
                    <Text style={styles.typeText}>{item.type.toUpperCase()}</Text>
                  </View>
                  <Text style={styles.orgName}>{item.orgName}</Text>
                </View>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardBody}>{item.summary}</Text>
                <Text style={styles.metaText}>{formatMeta(item)}</Text>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

function formatMeta(item: FeedItem) {
  if (item.type === 'event' && item.startsAt) {
    const date = formatShortDate(item.startsAt);
    const time = formatShortTime(item.startsAt);
    const parts = [date, time].filter(Boolean).join(' · ');
    const location = item.location ? ` · ${item.location}` : '';
    return `${parts}${location}`;
  }

  if (item.type === 'action' && item.timeEstimateMinutes) {
    return `Estimated time: ${item.timeEstimateMinutes} min`;
  }

  return `Posted ${formatShortDate(item.publishedAt)}`;
}

function formatShortDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function formatShortTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xl,
  },
  header: {
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerCopy: {
    flex: 1,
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
  sectionLabel: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  helperText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
  },
  filterButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceStrong,
  },
  filterButtonText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.ink,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.lg,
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
  chipDisabled: {
    opacity: 0.5,
  },
  chipText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.ink,
  },
  chipTextSelected: {
    color: colors.inkOnAccent,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  toggleChip: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceStrong,
  },
  list: {
    marginTop: spacing.lg,
    gap: spacing.lg,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typePill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: spacing.lg,
    backgroundColor: colors.surfaceStrong,
  },
  typeText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.muted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  orgName: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
  },
  metaText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
  },
  skeletonLine: {
    height: 12,
    borderRadius: 8,
    backgroundColor: colors.surfaceStrong,
  },
  skeletonTitle: {
    width: '60%',
  },
  skeletonBody: {
    width: '80%',
  },
  skeletonMetaRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  skeletonPill: {
    width: 80,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.surfaceStrong,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(27, 27, 27, 0.4)',
    justifyContent: 'flex-end',
  },
  modalDismiss: {
    ...StyleSheet.absoluteFillObject,
  },
  modalSheet: {
    padding: spacing.lg,
  },
  modalCard: {
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalClose: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
  },
  modalActions: {
    gap: spacing.sm,
  },
});
