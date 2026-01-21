import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ActionButton } from '../../components/ActionButton';
import { Card } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { radius, spacing } from '../../constants/layout';
import { colors, fonts } from '../../constants/theme';
import {
  ACTION_OPTIONS,
  HOURS_PER_MONTH_OPTIONS,
  LANGUAGE_OPTIONS,
  PREFERRED_TIME_OPTIONS,
  SKILL_OPTIONS,
  TOOL_OPTIONS,
} from '../../constants/profile-options';
import { useProfile } from '../../hooks/use-profile';
import { useProfileDraft } from '../../lib/profile/draft-store';

const EMPTY_INPUT = '';

export default function ProfileScreen() {
  const router = useRouter();
  const { profileDraft, updateProfileDraft } = useProfileDraft();
  const { status, error, isReady, saveChanges } = useProfile();
  const [skillInput, setSkillInput] = useState(EMPTY_INPUT);
  const [toolInput, setToolInput] = useState(EMPTY_INPUT);
  const [languageInput, setLanguageInput] = useState(EMPTY_INPUT);

  const isSaving = status === 'saving';
  const isLoading = status === 'loading';
  const canSave = isReady && !isSaving && !isLoading;

  const preferredTimes = profileDraft.preferredTimes;
  const actions = profileDraft.actions;
  const skills = profileDraft.skills;
  const tools = profileDraft.tools;
  const languages = profileDraft.languages;

  const skillChoices = useMemo(
    () => uniqueValues([...SKILL_OPTIONS, ...skills]),
    [skills]
  );
  const toolChoices = useMemo(() => uniqueValues([...TOOL_OPTIONS, ...tools]), [tools]);
  const languageChoices = useMemo(
    () => uniqueValues([...LANGUAGE_OPTIONS, ...languages]),
    [languages]
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
          <Text style={styles.subtitle}>Review and update your availability and skills.</Text>
        </View>

        {isLoading ? (
          <Card style={styles.card}>
            <View style={styles.statusRow}>
              <ActivityIndicator color={colors.accent} />
              <Text style={styles.cardBody}>Loading your saved profile...</Text>
            </View>
          </Card>
        ) : null}

        {error ? (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>We could not sync your profile</Text>
            <Text style={styles.cardBody}>{error}</Text>
          </Card>
        ) : null}

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Location (optional)</Text>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Neighborhood</Text>
            <TextInput
              value={profileDraft.neighborhood ?? ''}
              onChangeText={(value) =>
                updateProfileDraft({ neighborhood: normalizeOptionalText(value) })
              }
              placeholder="e.g. West Philly"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Home ZIP</Text>
            <TextInput
              value={profileDraft.homeZip ?? ''}
              onChangeText={(value) =>
                updateProfileDraft({ homeZip: normalizeOptionalText(value) })
              }
              placeholder="Optional"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              style={styles.input}
            />
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Availability</Text>
          <Text style={styles.cardBody}>How much time can you offer per month?</Text>
          <View style={styles.chipWrap}>
            {HOURS_PER_MONTH_OPTIONS.map((option) => (
              <SelectableChip
                key={option}
                label={option}
                selected={profileDraft.hoursPerMonth === option}
                onPress={() =>
                  updateProfileDraft({
                    hoursPerMonth: profileDraft.hoursPerMonth === option ? null : option,
                  })
                }
              />
            ))}
          </View>
          <Text style={styles.sectionLabel}>Preferred times</Text>
          <View style={styles.chipWrap}>
            {PREFERRED_TIME_OPTIONS.map((option) => (
              <SelectableChip
                key={option}
                label={option}
                selected={preferredTimes.includes(option)}
                onPress={() =>
                  updateProfileDraft({
                    preferredTimes: toggleValue(preferredTimes, option),
                  })
                }
              />
            ))}
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Ways you want to help</Text>
          <View style={styles.chipWrap}>
            {ACTION_OPTIONS.map((option) => (
              <SelectableChip
                key={option}
                label={option}
                selected={actions.includes(option)}
                onPress={() =>
                  updateProfileDraft({
                    actions: toggleValue(actions, option),
                  })
                }
              />
            ))}
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Skills (including tech)</Text>
          <View style={styles.chipWrap}>
            {skillChoices.map((option) => (
              <SelectableChip
                key={option}
                label={option}
                selected={skills.includes(option)}
                onPress={() =>
                  updateProfileDraft({
                    skills: toggleValue(skills, option),
                  })
                }
              />
            ))}
          </View>
          <AddRow
            value={skillInput}
            placeholder="Add a skill"
            onChangeText={setSkillInput}
            onAdd={() => {
              const next = appendValue(skills, skillInput);
              if (next !== skills) {
                updateProfileDraft({ skills: next });
                setSkillInput(EMPTY_INPUT);
              }
            }}
          />
          <Text style={styles.sectionLabel}>Tools</Text>
          <View style={styles.chipWrap}>
            {toolChoices.map((option) => (
              <SelectableChip
                key={option}
                label={option}
                selected={tools.includes(option)}
                onPress={() =>
                  updateProfileDraft({
                    tools: toggleValue(tools, option),
                  })
                }
              />
            ))}
          </View>
          <AddRow
            value={toolInput}
            placeholder="Add a tool"
            onChangeText={setToolInput}
            onAdd={() => {
              const next = appendValue(tools, toolInput);
              if (next !== tools) {
                updateProfileDraft({ tools: next });
                setToolInput(EMPTY_INPUT);
              }
            }}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Constraints</Text>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Mobility needs</Text>
            <TextInput
              value={profileDraft.mobilityNeeds ?? ''}
              onChangeText={(value) =>
                updateProfileDraft({ mobilityNeeds: normalizeOptionalText(value) })
              }
              placeholder="Optional"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
          </View>
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Childcare constraints</Text>
            <TextInput
              value={profileDraft.childcare ?? ''}
              onChangeText={(value) =>
                updateProfileDraft({ childcare: normalizeOptionalText(value) })
              }
              placeholder="Optional"
              placeholderTextColor={colors.muted}
              style={styles.input}
            />
          </View>
          <Text style={styles.sectionLabel}>Languages</Text>
          <View style={styles.chipWrap}>
            {languageChoices.map((option) => (
              <SelectableChip
                key={option}
                label={option}
                selected={languages.includes(option)}
                onPress={() =>
                  updateProfileDraft({
                    languages: toggleValue(languages, option),
                  })
                }
              />
            ))}
          </View>
          <AddRow
            value={languageInput}
            placeholder="Add a language"
            onChangeText={setLanguageInput}
            onAdd={() => {
              const next = appendValue(languages, languageInput);
              if (next !== languages) {
                updateProfileDraft({ languages: next });
                setLanguageInput(EMPTY_INPUT);
              }
            }}
          />
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Issues</Text>
          {profileDraft.issueTags.length > 0 ? (
            <Text style={styles.cardBody}>{profileDraft.issueTags.join(', ')}</Text>
          ) : (
            <Text style={styles.cardBody}>No issues selected yet.</Text>
          )}
          <ActionButton
            label="Edit issues"
            variant="secondary"
            onPress={() => router.push('/issue-selection')}
            style={styles.inlineButton}
          />
        </Card>

        <View style={styles.buttonColumn}>
          <ActionButton
            label={isSaving ? 'Saving...' : 'Save profile'}
            onPress={() => void saveChanges()}
            disabled={!canSave}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function SelectableChip({ label, selected, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && styles.chipPressed,
      ]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

type AddRowProps = {
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
  onAdd: () => void;
};

function AddRow({ value, placeholder, onChangeText, onAdd }: AddRowProps) {
  return (
    <View style={styles.addRow}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        returnKeyType="done"
        onSubmitEditing={onAdd}
        style={[styles.input, styles.addInput]}
      />
      <Pressable
        accessibilityRole="button"
        onPress={onAdd}
        style={({ pressed }) => [styles.addButton, pressed && styles.chipPressed]}
      >
        <Text style={styles.addButtonText}>Add</Text>
      </Pressable>
    </View>
  );
}

function normalizeOptionalText(value: string) {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function uniqueValues(values: string[]) {
  return Array.from(new Set(values));
}

function toggleValue(values: string[], nextValue: string) {
  return values.includes(nextValue)
    ? values.filter((value) => value !== nextValue)
    : [...values, nextValue];
}

function appendValue(values: string[], nextValue: string) {
  const trimmed = nextValue.trim();
  if (!trimmed) {
    return values;
  }
  const lower = trimmed.toLowerCase();
  if (values.some((value) => value.toLowerCase() === lower)) {
    return values;
  }
  return [...values, trimmed];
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
  fieldGroup: {
    gap: spacing.xs,
  },
  fieldLabel: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.surface,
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
    fontSize: 12,
    color: colors.ink,
  },
  chipTextSelected: {
    color: colors.inkOnAccent,
  },
  sectionLabel: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    marginTop: spacing.sm,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  addInput: {
    flex: 1,
  },
  addButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceStrong,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addButtonText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.ink,
  },
  inlineButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  buttonColumn: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
